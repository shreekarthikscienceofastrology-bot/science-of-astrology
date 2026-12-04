import com.sun.net.httpserver.*;
import java.io.*;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.net.Socket;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.SimpleDateFormat;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * SHREE KARTHIK SCIENCE OF ASTROLOGY
 * Enterprise Java Web Server, Order Dispatcher & Supabase REST Bridge
 * Built on standard Java SE (JDK 24) — Zero external dependencies.
 */
public class AstrologyServer {
    private static final Properties DOTENV = loadDotEnv();
    private static final int DEFAULT_PORT = 3000;
    private static final String ADMIN_PASSWORD = getConfigValue("ADMIN_PASSWORD", "karthik2026");
    public static final String NOTIFICATION_EMAIL = getConfigValue(
            "NOTIFICATION_EMAIL", "shreekarthikscienceofastrology@gmail.com");

    private static final Path ROOT_DIR = Paths.get(".").toAbsolutePath().normalize();
    private static final Path DATA_DIR = ROOT_DIR.resolve("data");
    
    // Active Admin Sessions (token -> expiry timestamp in ms)
    private static final Map<String, Long> activeSessions = new ConcurrentHashMap<>();
    private static final long SESSION_LIFETIME_MS = 24L * 60 * 60 * 1000; // 24 hours

    // HTTP Client for Supabase REST API communication
    private static final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private static Properties loadDotEnv() {
        Properties properties = new Properties();
        Path envFile = Paths.get(".env").toAbsolutePath().normalize();
        if (!Files.exists(envFile)) return properties;
        try (Reader reader = Files.newBufferedReader(envFile, StandardCharsets.UTF_8)) {
            properties.load(reader);
            System.out.println("Loaded local configuration from " + envFile);
            return properties;
        } catch (IOException ex) {
            throw new ExceptionInInitializerError("Could not read " + envFile + ": " + ex.getMessage());
        }
    }

    private static String getConfigValue(String name, String defaultValue) {
        String environmentValue = System.getenv(name);
        if (environmentValue != null && !environmentValue.isBlank()) return environmentValue;
        String fileValue = DOTENV.getProperty(name);
        return fileValue == null || fileValue.isBlank() ? defaultValue : fileValue.trim();
    }

    private static boolean isSmtpConfigured() {
        return !getConfigValue("SMTP_HOST", "").isBlank()
                && !getConfigValue("SMTP_USER", "").isBlank()
                && !getConfigValue("SMTP_PASSWORD", "").isBlank();
    }

    public static void main(String[] args) throws IOException {
        int port = DEFAULT_PORT;
        if (args.length > 0) {
            try {
                port = Integer.parseInt(args[0]);
            } catch (NumberFormatException ignored) {}
        }

        // Ensure directories exist
        if (!Files.exists(DATA_DIR)) Files.createDirectories(DATA_DIR);

        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        // API Authentication
        server.createContext("/api/admin/login", new AdminLoginHandler());
        server.createContext("/api/admin/verify", new AdminVerifyHandler());
        server.createContext("/api/admin/logout", new AdminLogoutHandler());

        // Order Management & Email Notifications
        server.createContext("/api/orders", new OrdersHandler());
        server.createContext("/api/orders/create", new CreateOrderHandler());
        server.createContext("/api/orders/update-status", new UpdateOrderStatusHandler());
        server.createContext("/api/orders/delete", new DeleteOrderHandler());
        server.createContext("/api/email-dispatches", new EmailDispatchesHandler());

        // Gemstone Catalog & Inventory
        server.createContext("/api/gemstones", new GemstonesHandler());
        server.createContext("/api/gemstones/create", new CreateGemstoneHandler());
        server.createContext("/api/gemstones/update", new UpdateGemstoneHandler());
        server.createContext("/api/gemstones/delete", new DeleteGemstoneHandler());

        // Contact & Consultations
        server.createContext("/api/contact", new ContactInquiryHandler());

        // Supabase Database Integration
        server.createContext("/api/supabase/config", new SupabaseConfigHandler());
        server.createContext("/api/supabase/test", new SupabaseTestHandler());
        server.createContext("/api/supabase/sync", new SupabaseSyncHandler());

        // Static Web Resource Serving
        server.createContext("/", new StaticFileHandler());

        server.start();
        System.out.println("✦ =============================================================== ✦");
        System.out.println("  SHREE KARTHIK SCIENCE OF ASTROLOGY — ENTERPRISE JAVA SERVER");
        System.out.println("  Running on: http://localhost:" + port);
        System.out.println("  Java Runtime: " + System.getProperty("java.version") + " (" + System.getProperty("java.vendor") + ")");
        System.out.println("  Admin Sanctuary: http://localhost:" + port + "/updates");
        System.out.println("  Order Notification Dispatcher: " + NOTIFICATION_EMAIL);
        System.out.println("  Supabase Database Gateway: Active & Synchronized");
        System.out.println("  Clean Routes: / (Home), /about (About), /contact (Contact), /updates (Admin)");
        System.out.println("  Currency: Strictly INR (₹)");
        System.out.println("✦ =============================================================== ✦");
    }

    // =========================================================================
    // Authentication Helpers
    // =========================================================================

    private static String extractSessionToken(HttpExchange exchange) {
        String authHeader = exchange.getRequestHeaders().getFirst("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            return authHeader.substring(7).trim();
        }

        String tokenHeader = exchange.getRequestHeaders().getFirst("X-Admin-Token");
        if (tokenHeader != null && !tokenHeader.isBlank()) {
            return tokenHeader.trim();
        }

        String cookieHeader = exchange.getRequestHeaders().getFirst("Cookie");
        if (cookieHeader != null) {
            String[] cookies = cookieHeader.split(";");
            for (String cookie : cookies) {
                String[] parts = cookie.trim().split("=", 2);
                if (parts.length == 2 && "admin_session".equals(parts[0].trim())) {
                    return parts[1].trim();
                }
            }
        }
        return null;
    }

    private static boolean isAuthenticated(HttpExchange exchange) {
        String token = extractSessionToken(exchange);
        if (token == null || token.isBlank()) return false;

        Long expiry = activeSessions.get(token);
        if (expiry == null) return false;

        if (System.currentTimeMillis() > expiry) {
            activeSessions.remove(token);
            return false;
        }

        activeSessions.put(token, System.currentTimeMillis() + SESSION_LIFETIME_MS);
        return true;
    }

    private static void sendJsonResponse(HttpExchange exchange, int statusCode, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Admin-Token");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static String readRequestBody(HttpExchange exchange) throws IOException {
        try (InputStream is = exchange.getRequestBody()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    // =========================================================================
    // Order Email Notification Dispatcher
    // =========================================================================

    private static boolean sendSmtpEmail(String recipient, String subject, String body) {
        return sendSmtpEmail(recipient, subject, body, null, null);
    }

    private static boolean sendSmtpEmail(String recipient, String subject, String body, String replyTo) {
        return sendSmtpEmail(recipient, subject, body, null, replyTo);
    }

    private static boolean sendSmtpEmail(String recipient, String subject, String body, String htmlBody, String replyTo) {
        String host = getConfigValue("SMTP_HOST", "");
        String user = getConfigValue("SMTP_USER", "");
        String password = getConfigValue("SMTP_PASSWORD", "");
        if (host == null || host.isBlank() || user == null || password == null) return false;
        if (!recipient.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) return false;

        int port;
        try {
            port = Integer.parseInt(getConfigValue("SMTP_PORT", "465"));
        } catch (Exception ex) {
            port = 465;
        }

        try (SSLSocket socket = (SSLSocket) SSLSocketFactory.getDefault().createSocket()) {
            socket.connect(new InetSocketAddress(host, port), 10000);
            socket.setSoTimeout(10000);
            socket.startHandshake();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                 PrintWriter writer = new PrintWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8), true)) {
                if (!readSmtpResponse(reader).startsWith("220")) return false;

                writer.println("EHLO localhost");
                if (!readSmtpResponse(reader).startsWith("250")) return false;

                String auth = Base64.getEncoder().encodeToString(("\u0000" + user + "\u0000" + password).getBytes(StandardCharsets.UTF_8));
                writer.println("AUTH PLAIN " + auth);
                if (!readSmtpResponse(reader).startsWith("235")) return false;

                writer.println("MAIL FROM:<" + user + ">");
                if (!readSmtpResponse(reader).startsWith("250")) return false;
                writer.println("RCPT TO:<" + recipient + ">");
                String recipientResponse = readSmtpResponse(reader);
                if (!recipientResponse.startsWith("250") && !recipientResponse.startsWith("251")) return false;

                writer.println("DATA");
                if (!readSmtpResponse(reader).startsWith("354")) return false;
                String encodedSubject = Base64.getEncoder().encodeToString(subject.getBytes(StandardCharsets.UTF_8));
                String encodedBody = Base64.getMimeEncoder(76, "\r\n".getBytes(StandardCharsets.US_ASCII))
                        .encodeToString(body.getBytes(StandardCharsets.UTF_8));
                writer.println("From: " + user);
                writer.println("To: " + recipient);
                if (replyTo != null && replyTo.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
                    writer.println("Reply-To: " + replyTo);
                }
                writer.println("Subject: =?UTF-8?B?" + encodedSubject + "?=");
                writer.println("MIME-Version: 1.0");
                if (htmlBody == null || htmlBody.isBlank()) {
                    writer.println("Content-Type: text/plain; charset=UTF-8");
                    writer.println("Content-Transfer-Encoding: base64");
                    writer.println();
                    writer.println(encodedBody);
                } else {
                    String boundary = "=_ShreeKarthik_" + UUID.randomUUID().toString().replace("-", "");
                    String encodedHtml = Base64.getMimeEncoder(76, "\r\n".getBytes(StandardCharsets.US_ASCII))
                            .encodeToString(htmlBody.getBytes(StandardCharsets.UTF_8));
                    writer.println("Content-Type: multipart/alternative; boundary=\"" + boundary + "\"");
                    writer.println();
                    writer.println("--" + boundary);
                    writer.println("Content-Type: text/plain; charset=UTF-8");
                    writer.println("Content-Transfer-Encoding: base64");
                    writer.println();
                    writer.println(encodedBody);
                    writer.println("--" + boundary);
                    writer.println("Content-Type: text/html; charset=UTF-8");
                    writer.println("Content-Transfer-Encoding: base64");
                    writer.println();
                    writer.println(encodedHtml);
                    writer.println("--" + boundary + "--");
                }
                writer.println(".");

                boolean accepted = readSmtpResponse(reader).startsWith("250");
                writer.println("QUIT");
                return accepted && !writer.checkError();
            }
        } catch (Exception ex) {
            System.err.println("SMTP delivery failed: " + ex.getMessage());
            return false;
        }
    }

    private static String readSmtpResponse(BufferedReader reader) throws IOException {
        StringBuilder response = new StringBuilder();
        String line;
        do {
            line = reader.readLine();
            if (line == null) return response.toString();
            if (!response.isEmpty()) response.append('\n');
            response.append(line);
        } while (line.length() >= 4 && line.charAt(3) == '-');
        return response.toString();
    }

    private static String htmlEscape(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private static String emailValue(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private static String emailShell(String eyebrow, String heading, String intro, String content) {
        return "<!doctype html><html lang=\"en\"><head><meta charset=\"UTF-8\">"
                + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">"
                + "<meta name=\"color-scheme\" content=\"light\">"
                + "<title>" + htmlEscape(heading) + "</title></head>"
                + "<body style=\"margin:0;padding:0;background:#f4f1e9;color:#29251d;font-family:Arial,Helvetica,sans-serif;\">"
                + "<div style=\"display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;\">"
                + htmlEscape(intro) + "</div>"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" border=\"0\" style=\"background:#f4f1e9;padding:32px 12px;\">"
                + "<tr><td align=\"center\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" border=\"0\" style=\"max-width:640px;background:#ffffff;border:1px solid #e8dfcb;border-radius:16px;overflow:hidden;\">"
                + "<tr><td style=\"background:#29251d;padding:30px 32px;text-align:left;\">"
                + "<div style=\"font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#e5c878;font-weight:bold;\">SHREE KARTHIK</div>"
                + "<div style=\"font-size:12px;color:#f8f4ea;margin-top:5px;\">Science of Astrology</div>"
                + "<div style=\"height:1px;background:#75643b;margin:22px 0 18px;\"></div>"
                + "<div style=\"font-size:10px;letter-spacing:1.6px;text-transform:uppercase;color:#e5c878;font-weight:bold;\">"
                + htmlEscape(eyebrow) + "</div>"
                + "<h1 style=\"font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#ffffff;margin:8px 0 0;\">"
                + htmlEscape(heading) + "</h1></td></tr>"
                + "<tr><td style=\"padding:28px 32px 32px;\">"
                + "<p style=\"font-size:14px;line-height:1.7;color:#625b4d;margin:0 0 20px;\">" + htmlEscape(intro) + "</p>"
                + content
                + "<div style=\"border-top:1px solid #eee8da;margin-top:28px;padding-top:18px;font-size:11px;line-height:1.7;color:#817968;\">"
                + "Shree Karthik Science of Astrology<br>Coimbatore, Tamil Nadu, India<br>"
                + "<a href=\"mailto:shreekarthikscienceofastrology@gmail.com\" style=\"color:#806522;text-decoration:none;\">shreekarthikscienceofastrology@gmail.com</a>"
                + " &nbsp;·&nbsp; <a href=\"https://wa.me/919655375550\" style=\"color:#806522;text-decoration:none;\">WhatsApp: +91 96553 75550</a>"
                + "</div></td></tr></table>"
                + "<div style=\"max-width:640px;padding:14px 8px 0;text-align:center;font-size:10px;color:#938b7b;\">A thoughtful note from the Shree Karthik team</div>"
                + "</td></tr></table></body></html>";
    }

    private static String emailInfoRow(String label, String value) {
        return "<tr><td style=\"padding:11px 12px;border-bottom:1px solid #eee8da;color:#786f60;font-size:12px;width:38%;vertical-align:top;\">"
                + htmlEscape(label) + "</td><td style=\"padding:11px 12px;border-bottom:1px solid #eee8da;color:#29251d;font-size:13px;font-weight:600;vertical-align:top;\">"
                + value + "</td></tr>";
    }

    private static String buildOrderAdminHtml(String orderId, String gemName, String total,
                                               String buyerName, String buyerPhone, String buyerEmail,
                                               String buyerAddress, String buyerGotra, String notes, String dateStr) {
        String details = "<div style=\"background:#fbf8f0;border:1px solid #e8dfcb;border-radius:12px;padding:18px;margin:0 0 18px;\">"
                + "<div style=\"font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#806522;font-weight:bold;\">Order reference</div>"
                + "<div style=\"font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:bold;color:#29251d;margin-top:6px;\">"
                + htmlEscape(orderId) + "</div><div style=\"font-size:12px;color:#786f60;margin-top:5px;\">" + htmlEscape(dateStr) + "</div></div>"
                + "<div style=\"background:#29251d;border-radius:12px;padding:18px 20px;margin:0 0 22px;color:#fff;\">"
                + "<div style=\"font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#e5c878;\">Order total</div>"
                + "<div style=\"font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:bold;color:#fff;margin-top:5px;\">"
                + htmlEscape(emailValue(total, "₹0")) + "</div><div style=\"font-size:11px;color:#e9dfc4;margin-top:4px;\">INR · Gemstone order</div></div>"
                + "<h2 style=\"font-family:Georgia,'Times New Roman',serif;font-size:17px;color:#29251d;margin:24px 0 10px;\">Purchase details</h2>"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"border:1px solid #eee8da;border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden;\">"
                + emailInfoRow("Gemstone", htmlEscape(gemName))
                + emailInfoRow("Consecration", "Requested before dispatch")
                + "</table>"
                + "<h2 style=\"font-family:Georgia,'Times New Roman',serif;font-size:17px;color:#29251d;margin:24px 0 10px;\">Customer details</h2>"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"border:1px solid #eee8da;border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden;\">"
                + emailInfoRow("Name", htmlEscape(emailValue(buyerName, "Customer")))
                + emailInfoRow("Email", buyerEmail == null ? "Not provided" : "<a href=\"mailto:" + htmlEscape(buyerEmail) + "\" style=\"color:#806522;\">" + htmlEscape(buyerEmail) + "</a>")
                + emailInfoRow("Phone", buyerPhone == null ? "Not provided" : "<a href=\"tel:" + htmlEscape(buyerPhone) + "\" style=\"color:#806522;\">" + htmlEscape(buyerPhone) + "</a>")
                + emailInfoRow("Shipping address", htmlEscape(emailValue(buyerAddress, "Pending confirmation")).replace("\n", "<br>"))
                + emailInfoRow("Gotra / Nakshatra", htmlEscape(emailValue(buyerGotra, "Not specified")))
                + "</table>"
                + (notes == null || notes.isBlank() ? "" : "<div style=\"margin-top:18px;padding:14px 16px;border-left:3px solid #c5a454;background:#fbf8f0;font-size:12px;line-height:1.6;color:#625b4d;\"><strong style=\"color:#29251d;\">Customer note</strong><br>" + htmlEscape(notes).replace("\n", "<br>") + "</div>")
                + "<div style=\"margin-top:22px;padding:14px 16px;background:#f5f2e9;border-radius:10px;font-size:12px;line-height:1.6;color:#625b4d;\">"
                + "<strong style=\"color:#29251d;\">Next step</strong><br>Review this order in the Admin Sanctuary and contact the customer to confirm processing and delivery details.</div>";
        return emailShell("New gemstone order", "A new order has arrived", "A customer has submitted a gemstone order. The details are ready for review.", details);
    }

    private static String buildOrderCustomerHtml(String orderId, String gemName, String total, String buyerName) {
        String content = "<div style=\"padding:16px 18px;background:#f5f8f1;border:1px solid #dce8d1;border-radius:12px;margin:0 0 20px;\">"
                + "<div style=\"font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#526b42;font-weight:bold;\">Order received</div>"
                + "<div style=\"font-size:13px;color:#435239;margin-top:6px;\">Your order is safely recorded. Our team will follow up with you about the next steps.</div></div>"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"border:1px solid #eee8da;border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden;\">"
                + emailInfoRow("Order reference", htmlEscape(orderId))
                + emailInfoRow("Gemstone", htmlEscape(gemName))
                + emailInfoRow("Order total", htmlEscape(emailValue(total, "INR")))
                + emailInfoRow("Current status", "Received · Pending confirmation")
                + "</table>"
                + "<p style=\"font-size:12px;line-height:1.7;color:#625b4d;margin:20px 0 0;\">Please keep your order reference for future communication. Our team will contact you if any details need confirmation.</p>"
                + "<div style=\"text-align:center;margin:22px 0 0;\"><a href=\"https://wa.me/919655375550\" style=\"display:inline-block;background:#806522;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:12px;font-weight:bold;\">Contact our team on WhatsApp</a></div>";
        return emailShell("Order confirmation", "Thank you, " + emailValue(buyerName, "Customer"), "We have received your gemstone order and are preparing the next steps.", content);
    }

    private static String buildContactAdminHtml(String name, String email, String phone, String service, String message, String submittedAt) {
        String content = "<div style=\"background:#fbf8f0;border:1px solid #e8dfcb;border-radius:12px;padding:18px;margin:0 0 18px;\">"
                + "<div style=\"font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#806522;font-weight:bold;\">Service of interest</div>"
                + "<div style=\"font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#29251d;margin-top:6px;\">" + htmlEscape(emailValue(service, "General inquiry")) + "</div>"
                + "<div style=\"font-size:11px;color:#786f60;margin-top:7px;\">" + htmlEscape(submittedAt) + "</div></div>"
                + "<h2 style=\"font-family:Georgia,'Times New Roman',serif;font-size:17px;color:#29251d;margin:20px 0 10px;\">Seeker details</h2>"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"border:1px solid #eee8da;border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden;\">"
                + emailInfoRow("Name", htmlEscape(name))
                + emailInfoRow("Email", "<a href=\"mailto:" + htmlEscape(email) + "\" style=\"color:#806522;\">" + htmlEscape(email) + "</a>")
                + emailInfoRow("Phone", "<a href=\"tel:" + htmlEscape(phone) + "\" style=\"color:#806522;\">" + htmlEscape(phone) + "</a>")
                + "</table>"
                + "<h2 style=\"font-family:Georgia,'Times New Roman',serif;font-size:17px;color:#29251d;margin:24px 0 10px;\">Message</h2>"
                + "<div style=\"padding:16px;background:#fbf8f0;border-radius:10px;border:1px solid #eee8da;font-size:13px;line-height:1.75;color:#484236;\">"
                + htmlEscape(message).replace("\n", "<br>") + "</div>"
                + "<div style=\"text-align:center;margin:22px 0 0;\"><a href=\"mailto:" + htmlEscape(email) + "\" style=\"display:inline-block;background:#806522;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:12px;font-weight:bold;\">Reply to this inquiry</a></div>";
        return emailShell("Website inquiry", "A seeker has reached out", "A new message was submitted through the Contact page.", content);
    }

    private static String buildContactCustomerHtml(String name, String service) {
        String content = "<div style=\"padding:16px 18px;background:#f5f8f1;border:1px solid #dce8d1;border-radius:12px;margin:0 0 20px;\">"
                + "<div style=\"font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#526b42;font-weight:bold;\">Inquiry received</div>"
                + "<div style=\"font-size:13px;line-height:1.7;color:#435239;margin-top:6px;\">Thank you for reaching out. Your message has been received by our team.</div></div>"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"border:1px solid #eee8da;border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden;\">"
                + emailInfoRow("Name", htmlEscape(name))
                + emailInfoRow("Service", htmlEscape(emailValue(service, "General inquiry")))
                + emailInfoRow("Status", "Received · Awaiting review")
                + "</table>"
                + "<p style=\"font-size:12px;line-height:1.7;color:#625b4d;margin:20px 0 0;\">Our team will review your inquiry and get back to you. If your request is urgent, contact us directly using the details below.</p>"
                + "<div style=\"text-align:center;margin:22px 0 0;\"><a href=\"https://wa.me/919655375550\" style=\"display:inline-block;background:#806522;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:12px;font-weight:bold;\">Contact our team on WhatsApp</a></div>";
        return emailShell("Inquiry confirmation", "Thank you for contacting us, " + emailValue(name, "Seeker"),
                "We have received your message about " + emailValue(service, "your inquiry") + ".", content);
    }

    private static String buildOrderStatusHtml(String orderId, String buyerName, String gemName,
                                               String status, String tracking) {
        String details = "<div style=\"background:#fbf8f0;border:1px solid #e8dfcb;border-radius:12px;padding:18px;margin:0 0 18px;\">"
                + "<div style=\"font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#806522;font-weight:bold;\">Order reference</div>"
                + "<div style=\"font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:bold;color:#29251d;margin-top:6px;\">"
                + htmlEscape(orderId) + "</div></div>"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"border:1px solid #eee8da;border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden;\">"
                + emailInfoRow("Gemstone", htmlEscape(gemName))
                + emailInfoRow("Order status", htmlEscape(status))
                + (tracking == null || tracking.isBlank() ? "" : emailInfoRow("Courier / tracking", htmlEscape(tracking)))
                + "</table>"
                + "<p style=\"font-size:12px;line-height:1.7;color:#625b4d;margin:20px 0 0;\">For help with your order, reply to this email or contact our team.</p>";
        return emailShell("Order update", "Your gemstone order has been updated",
                "Namaste " + emailValue(buyerName, "Seeker") + ", there is an update for your order.", details);
    }

    private static Map<String, String> dispatchOrderNotificationEmail(String orderJson) {
        try {
            String orderId = extractJsonField(orderJson, "id");
            if (orderId == null || orderId.isBlank()) orderId = "SK-" + (System.currentTimeMillis() % 1000000);
            String gemName = extractJsonField(orderJson, "gemName");
            if (gemName == null) gemName = extractJsonField(orderJson, "gemstoneName");
            if (gemName == null) gemName = "Sacred Gemstone";
            String total = extractJsonField(orderJson, "total");
            if (total == null) total = extractJsonField(orderJson, "totalPriceINR");
            String buyerName = extractJsonField(orderJson, "buyerName");
            String buyerPhone = extractJsonField(orderJson, "buyerPhone");
            String buyerEmail = extractJsonField(orderJson, "buyerEmail");
            String buyerGotra = extractJsonField(orderJson, "buyerGotra");
            String buyerAddress = extractJsonField(orderJson, "buyerAddress");
            String notes = extractJsonField(orderJson, "specialNotes");
            String dateStr = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss z").format(new Date());

            String subject = "✦ NEW GEMSTONE ORDER: " + orderId + " - " + (buyerName != null ? buyerName : "Seeker") + " (" + (total != null ? total : "INR") + ")";
            
            StringBuilder emailBody = new StringBuilder();
            emailBody.append("=================================================================\n");
            emailBody.append("  SHREE KARTHIK SCIENCE OF ASTROLOGY — NEW ORDER NOTIFICATION\n");
            emailBody.append("=================================================================\n");
            emailBody.append("Recipient Mailbox: ").append(NOTIFICATION_EMAIL).append("\n");
            emailBody.append("Date & Timestamp:  ").append(dateStr).append("\n");
            emailBody.append("Order Reference:   ").append(orderId).append("\n");
            emailBody.append("-----------------------------------------------------------------\n");
            emailBody.append("SEEKER / BUYER INFORMATION:\n");
            emailBody.append("  • Full Name:         ").append(buyerName != null ? buyerName : "Seeker").append("\n");
            emailBody.append("  • Phone / WhatsApp:  ").append(buyerPhone != null ? buyerPhone : "N/A").append("\n");
            emailBody.append("  • Email:             ").append(buyerEmail != null ? buyerEmail : "N/A").append("\n");
            emailBody.append("  • Gotra / Nakshatra: ").append(buyerGotra != null ? buyerGotra : "Not specified").append("\n");
            emailBody.append("  • Shipping Address:  ").append(buyerAddress != null ? buyerAddress : "Pending confirmation").append("\n");
            if (notes != null && !notes.isBlank()) {
                emailBody.append("  • Special Notes:     ").append(notes).append("\n");
            }
            emailBody.append("-----------------------------------------------------------------\n");
            emailBody.append("SACRED GEMSTONE PURCHASE DETAILS:\n");
            emailBody.append("  • Gemstone:          ").append(gemName).append("\n");
            emailBody.append("  • Total Cost (INR):  ").append(total != null ? total : "₹0").append("\n");
            emailBody.append("  • Currency:          Strictly INR (₹)\n");
            emailBody.append("  • Prana Pratishtha:  Consecrated in seeker's name before dispatch\n");
            emailBody.append("-----------------------------------------------------------------\n");
            emailBody.append("STATUS: Order logged and pending admin review.\n");
            emailBody.append("=================================================================\n");
            String adminHtmlBody = buildOrderAdminHtml(orderId, gemName, total, buyerName,
                    buyerPhone, buyerEmail, buyerAddress, buyerGotra, notes, dateStr);

            String smtpHost = getConfigValue("SMTP_HOST", "");
            String smtpUser = getConfigValue("SMTP_USER", "");
            String smtpPassword = getConfigValue("SMTP_PASSWORD", "");
            boolean smtpConfigured = smtpHost != null && !smtpHost.isBlank()
                    && smtpUser != null && !smtpUser.isBlank()
                    && smtpPassword != null && !smtpPassword.isBlank();

                String adminEmailStatus = smtpConfigured
                    ? (sendSmtpEmail(NOTIFICATION_EMAIL, subject, emailBody.toString(), adminHtmlBody, null) ? "SENT" : "FAILED")
                    : "NOT_CONFIGURED";
            String customerEmailStatus = "SKIPPED";
            String customerSubject = "Order confirmation " + orderId + " | Shree Karthik Science of Astrology";
            if (buyerEmail != null && buyerEmail.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
                String customerBody = "Dear " + (buyerName != null ? buyerName : "Customer") + ",\n\n"
                        + "We have received your gemstone order.\n\n"
                        + "Order reference: " + orderId + "\n"
                        + "Gemstone: " + gemName + "\n"
                        + "Total: " + (total != null ? total : "INR") + "\n"
                        + "Order status: Pending confirmation\n\n"
                        + "We will contact you with further updates about your order and lab certificate.\n\n"
                        + "Shree Karthik Science of Astrology";
                String customerHtmlBody = buildOrderCustomerHtml(orderId, gemName, total, buyerName);
                customerEmailStatus = smtpConfigured
                        ? (sendSmtpEmail(buyerEmail, customerSubject, customerBody, customerHtmlBody, null) ? "SENT" : "FAILED")
                        : "NOT_CONFIGURED";
                recordEmailDispatch(orderId, buyerEmail, customerSubject, dateStr, customerEmailStatus,
                        buyerName, buyerPhone, gemName, total);
            }
            System.out.println("\n✦ [BUSINESS EMAIL " + adminEmailStatus + "; CUSTOMER EMAIL " + customerEmailStatus + "] ✦");
            System.out.println(emailBody.toString());

            recordEmailDispatch(orderId, NOTIFICATION_EMAIL, subject, dateStr, adminEmailStatus,
                    buyerName, buyerPhone, gemName, total);

            // Sync order to Supabase asynchronously if configured
                syncOrderToSupabase(orderId, gemName, total, buyerName, buyerGotra, buyerEmail, buyerPhone, buyerAddress,
                    "SENT".equals(adminEmailStatus));
            return Map.of("business", adminEmailStatus, "customer", customerEmailStatus);

        } catch (Exception ex) {
            System.err.println("Notice in email dispatch: " + ex.getMessage());
            return Map.of("business", "FAILED", "customer", "FAILED");
        }
    }

    private static void recordEmailDispatch(String orderId, String recipient, String subject, String sentAt,
                                            String status, String buyerName, String buyerPhone,
                                            String gemName, String total) throws IOException {
        Path dispatchesFile = DATA_DIR.resolve("email_dispatches.json");
        String entry = String.format(
            "{\n  \"id\":\"%s\",\n  \"orderId\":\"%s\",\n  \"recipient\":\"%s\",\n  \"subject\":\"%s\",\n  \"sentAt\":\"%s\",\n  \"status\":\"%s\",\n  \"buyerName\":\"%s\",\n  \"buyerPhone\":\"%s\",\n  \"gemName\":\"%s\",\n  \"total\":\"%s\"\n}",
            UUID.randomUUID(), escapeJson(orderId), escapeJson(recipient), escapeJson(subject), escapeJson(sentAt),
            escapeJson(status), escapeJson(buyerName != null ? buyerName : "Seeker"),
            escapeJson(buyerPhone != null ? buyerPhone : ""), escapeJson(gemName), escapeJson(total != null ? total : "")
        );
        synchronized (OrdersHandler.class) {
            String existing = Files.exists(dispatchesFile)
                    ? Files.readString(dispatchesFile, StandardCharsets.UTF_8).trim() : "[]";
            if (existing.startsWith("[") && existing.endsWith("]")) {
                String inner = existing.substring(1, existing.length() - 1).trim();
                String updated = inner.isEmpty() ? "[\n  " + entry + "\n]" : "[\n  " + entry + ",\n  " + inner + "\n]";
                Files.writeString(dispatchesFile, updated, StandardCharsets.UTF_8);
            }
        }
    }

    // =========================================================================
    // Supabase REST Integration Helpers
    // =========================================================================

    private static Map<String, String> getSupabaseConfig() {
        Map<String, String> cfg = new HashMap<>();
        try {
            Path cfgFile = DATA_DIR.resolve("supabase_config.json");
            if (Files.exists(cfgFile)) {
                String json = Files.readString(cfgFile, StandardCharsets.UTF_8);
                String url = extractJsonField(json, "supabaseUrl");
                String key = extractJsonField(json, "supabaseKey");
                String serviceKey = extractJsonField(json, "supabaseServiceKey");
                if (url != null) cfg.put("url", url.trim().replaceAll("/+$", ""));
                if (key != null) cfg.put("key", key.trim());
                if (serviceKey != null && !serviceKey.isBlank()) {
                    cfg.put("serviceKey", serviceKey.trim());
                }
            }
        } catch (Exception ignored) {}
        String environmentUrl = getConfigValue("SUPABASE_URL", "");
        String environmentKey = getConfigValue("SUPABASE_ANON_KEY",
                getConfigValue("SUPABASE_PUBLISHABLE_KEY", ""));
        if (!environmentUrl.isBlank()) {
            cfg.put("url", environmentUrl.trim().replaceAll("/+$", ""));
        }
        if (!environmentKey.isBlank()) {
            cfg.put("key", environmentKey.trim());
        }
        String environmentServiceKey = getConfigValue("SUPABASE_SERVICE_ROLE_KEY", "");
        if (!environmentServiceKey.isBlank()) {
            cfg.put("serviceKey", environmentServiceKey.trim());
        }
        return cfg;
    }

    private static HttpRequest.Builder withSupabaseApiKey(HttpRequest.Builder request, String apiKey) {
        request.header("apikey", apiKey);
        if (!apiKey.startsWith("sb_secret_") && !apiKey.startsWith("sb_publishable_")) {
            request.header("Authorization", "Bearer " + apiKey);
        }
        return request;
    }

    private static void syncOrderToSupabase(String orderId, String gemName, String total,
                                            String buyerName, String buyerGotra, String buyerEmail, String buyerPhone, String buyerAddress,
                                            boolean notificationEmailSent) {
        Map<String, String> cfg = getSupabaseConfig();
        String url = cfg.get("url");
        String key = cfg.get("key");
        if (url == null || key == null || url.isBlank() || key.isBlank()) {
            return; // Supabase credentials not set yet
        }

        try {
            // Strip currency symbols and commas for numeric column
            String cleanTotal = total != null ? total.replaceAll("[^0-9.]", "") : "0";
            if (cleanTotal.isBlank()) cleanTotal = "0";

            String payload = String.format(
                "{\"id\":\"%s\",\"gem_name\":\"%s\",\"currency\":\"INR\",\"total_price_inr\":%s,\"buyer_name\":\"%s\",\"buyer_gotra\":\"%s\",\"buyer_email\":\"%s\",\"buyer_phone\":\"%s\",\"buyer_address\":\"%s\",\"notification_email_sent\":%b,\"notification_recipient\":\"%s\"}",
                escapeJson(orderId),
                escapeJson(gemName),
                cleanTotal,
                escapeJson(buyerName != null ? buyerName : ""),
                escapeJson(buyerGotra != null ? buyerGotra : ""),
                escapeJson(buyerEmail != null ? buyerEmail : ""),
                escapeJson(buyerPhone != null ? buyerPhone : ""),
                escapeJson(buyerAddress != null ? buyerAddress : ""),
                notificationEmailSent,
                NOTIFICATION_EMAIL
            );

            HttpRequest request = withSupabaseApiKey(HttpRequest.newBuilder(), key)
                    .uri(URI.create(url + "/rest/v1/orders"))
                    .header("Content-Type", "application/json")
                    .header("Prefer", "resolution=merge-duplicates")
                    .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                    .timeout(Duration.ofSeconds(6))
                    .build();

            httpClient.sendAsync(request, HttpResponse.BodyHandlers.ofString())
                    .thenAccept(res -> {
                        if (res.statusCode() >= 200 && res.statusCode() < 300) {
                            System.out.println("✔ Order " + orderId + " successfully synced to Supabase database!");
                        } else {
                            System.out.println("Notice: Supabase sync response status " + res.statusCode() + ": " + res.body());
                        }
                    })
                    .exceptionally(ex -> {
                        System.out.println("Notice: Supabase async sync: " + ex.getMessage());
                        return null;
                    });
        } catch (Exception ex) {
            System.err.println("Notice: Error preparing Supabase order sync: " + ex.getMessage());
        }
    }

    private static void syncGemstoneToSupabase(String gemId, String priceInrStr, String inStockStr) {
        Map<String, String> cfg = getSupabaseConfig();
        String url = cfg.get("url");
        String key = cfg.get("key");
        if (url == null || key == null || url.isBlank() || key.isBlank()) return;

        try {
            StringBuilder sb = new StringBuilder("{");
            boolean first = true;
            if (priceInrStr != null && !priceInrStr.isBlank()) {
                sb.append("\"price_inr\":").append(priceInrStr);
                first = false;
            }
            if (inStockStr != null) {
                if (!first) sb.append(",");
                sb.append("\"in_stock\":").append(Boolean.parseBoolean(inStockStr));
                first = false;
            }
            sb.append("}");

            String payload = sb.toString();
            if (payload.equals("{}")) return;

            HttpRequest request = withSupabaseApiKey(HttpRequest.newBuilder(), key)
                    .uri(URI.create(url + "/rest/v1/gemstones?id=eq." + gemId))
                    .header("Content-Type", "application/json")
                    .method("PATCH", HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                    .timeout(Duration.ofSeconds(6))
                    .build();

            httpClient.sendAsync(request, HttpResponse.BodyHandlers.ofString())
                    .thenAccept(res -> {
                        if (res.statusCode() >= 200 && res.statusCode() < 300) {
                            System.out.println("✔ Gemstone " + gemId + " updated in Supabase table!");
                        }
                    })
                    .exceptionally(ex -> null);
        } catch (Exception ignored) {}
    }

    // =========================================================================
    // API Handlers
    // =========================================================================

    /**
     * POST /api/admin/login
     */
    static class AdminLoginHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 405, "{\"error\":\"Method Not Allowed\"}");
                return;
            }

            String body = readRequestBody(exchange);
            String password = extractJsonField(body, "password");

            if (ADMIN_PASSWORD.equals(password)) {
                String token = UUID.randomUUID().toString();
                activeSessions.put(token, System.currentTimeMillis() + SESSION_LIFETIME_MS);

                exchange.getResponseHeaders().add("Set-Cookie", "admin_session=" + token + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400");
                String response = String.format("{\"success\":true,\"token\":\"%s\",\"user\":\"Shree Karthik Admin\",\"message\":\"Authentication successful\"}", token);
                sendJsonResponse(exchange, 200, response);
            } else {
                sendJsonResponse(exchange, 401, "{\"success\":false,\"error\":\"Invalid administrative passcode. Please verify and retry.\"}");
            }
        }
    }

    /**
     * GET /api/admin/verify
     */
    static class AdminVerifyHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }

            if (isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 200, "{\"authenticated\":true,\"user\":\"Shree Karthik Admin\",\"status\":\"Active Session\"}");
            } else {
                sendJsonResponse(exchange, 200, "{\"authenticated\":false,\"error\":\"Session expired or unauthorized\"}");
            }
        }
    }

    /**
     * POST /api/admin/logout
     */
    static class AdminLogoutHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }

            String token = extractSessionToken(exchange);
            if (token != null) activeSessions.remove(token);
            exchange.getResponseHeaders().add("Set-Cookie", "admin_session=; Path=/; HttpOnly; Max-Age=0");
            sendJsonResponse(exchange, 200, "{\"success\":true,\"message\":\"Logged out successfully\"}");
        }
    }

    /**
     * GET /api/orders (Protected)
     */
    static class OrdersHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }

            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"error\":\"Unauthorized. Admin authentication required.\"}");
                return;
            }

            Path ordersFile = DATA_DIR.resolve("orders.json");
            if (Files.exists(ordersFile)) {
                String content = Files.readString(ordersFile, StandardCharsets.UTF_8);
                sendJsonResponse(exchange, 200, content);
            } else {
                sendJsonResponse(exchange, 200, "[]");
            }
        }
    }

    /**
     * POST /api/orders/create (Public)
     */
    static class CreateOrderHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 405, "{\"error\":\"Method Not Allowed\"}");
                return;
            }

            String body = readRequestBody(exchange).trim();
            String orderId = extractJsonField(body, "id");
            String gemId = extractJsonField(body, "gemId");
            String gemName = extractJsonField(body, "gemName");
            String buyerName = extractJsonField(body, "buyerName");
            String buyerEmail = extractJsonField(body, "buyerEmail");
            String buyerPhone = extractJsonField(body, "buyerPhone");
            String buyerAddress = extractJsonField(body, "buyerAddress");
            if (!isJsonObject(body) || isBlank(orderId) || isBlank(gemId) || isBlank(gemName)
                    || isBlank(buyerName) || isBlank(buyerEmail) || isBlank(buyerPhone) || isBlank(buyerAddress)) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Order ID, gemstone, customer contact, and shipping address are required.\"}");
                return;
            }

            String catalogJson = Files.exists(DATA_DIR.resolve("gemstones.json"))
                    ? Files.readString(DATA_DIR.resolve("gemstones.json"), StandardCharsets.UTF_8) : "[]";
            String catalogGem = findJsonArrayObject(catalogJson, "id", gemId);
            if (catalogGem == null) {
                sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"This gemstone is no longer available in the catalog. Please refresh and try again.\"}");
                return;
            }
            if ("false".equalsIgnoreCase(extractJsonField(catalogGem, "inStock"))) {
                sendJsonResponse(exchange, 409, "{\"success\":false,\"error\":\"This gemstone is currently out of stock.\"}");
                return;
            }

            String priceText = extractJsonField(catalogGem, "priceINR");
            String confirmedTotal;
            try {
                java.math.BigDecimal price = new java.math.BigDecimal(priceText);
                if (price.signum() <= 0) throw new NumberFormatException();
                java.text.NumberFormat formatter = java.text.NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"));
                formatter.setMaximumFractionDigits(20);
                confirmedTotal = "₹" + formatter.format(price);
            } catch (Exception ex) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"A valid gemstone price is required to calculate the current catalog price.\"}");
                return;
            }
            String authoritativeGemName = extractJsonField(catalogGem, "name");
            body = replaceJsonStringField(body, "gemName", authoritativeGemName);
            body = replaceJsonStringField(body, "total", confirmedTotal);
            gemName = authoritativeGemName;

            // Save order in local JSON storage
            synchronized (OrdersHandler.class) {
                Path ordersFile = DATA_DIR.resolve("orders.json");
                if (Files.exists(ordersFile)) {
                    String existing = Files.readString(ordersFile, StandardCharsets.UTF_8).trim();
                    if (existing.startsWith("[") && existing.endsWith("]")) {
                        String inner = existing.substring(1, existing.length() - 1).trim();
                        String updated = inner.isEmpty() ? "[\n  " + body + "\n]" : "[\n  " + body + ",\n  " + inner + "\n]";
                        Files.writeString(ordersFile, updated, StandardCharsets.UTF_8);
                    } else {
                        Files.writeString(ordersFile, "[\n  " + body + "\n]", StandardCharsets.UTF_8);
                    }
                } else {
                    Files.writeString(ordersFile, "[\n  " + body + "\n]", StandardCharsets.UTF_8);
                }
            }

            boolean emailConfigured = isSmtpConfigured();
            String customerEmailStatus = buyerEmail.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")
                    ? (emailConfigured ? "QUEUED" : "NOT_CONFIGURED") : "SKIPPED";
            String response = String.format(
                "{\"success\":true,\"orderId\":\"%s\",\"total\":\"%s\",\"message\":\"Order registered successfully in INR.\",\"emailRecipient\":\"%s\",\"businessEmailStatus\":\"%s\",\"customerEmailStatus\":\"%s\"}",
                escapeJson(orderId), escapeJson(confirmedTotal), escapeJson(NOTIFICATION_EMAIL),
                emailConfigured ? "QUEUED" : "NOT_CONFIGURED", customerEmailStatus);
            sendJsonResponse(exchange, 201, response);
            final String savedOrderBody = body;
            final String savedOrderId = orderId;
            Thread.startVirtualThread(() -> {
                try {
                    dispatchOrderNotificationEmail(savedOrderBody);
                } catch (Exception ex) {
                    System.err.println("Order " + savedOrderId + " was saved, but email dispatch failed: " + ex.getMessage());
                }
            });
        }
    }

    /**
     * POST /api/orders/update-status (Protected)
     */
    static class UpdateOrderStatusHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"error\":\"Unauthorized. Admin authentication required.\"}");
                return;
            }

            String body = readRequestBody(exchange);
            String orderId = extractJsonField(body, "orderId");
            String newStatus = extractJsonField(body, "status");
            Set<String> validStatuses = Set.of(
                    "Pending Consecration",
                    "Consecrated in Puja",
                    "Dispatched / Courier Tracking Sent",
                    "Delivered");
            if (isBlank(orderId) || !validStatuses.contains(newStatus)) {
                sendJsonResponse(exchange, 400, "{\"error\":\"orderId and status are required\"}");
                return;
            }

            String updatedOrder;
            synchronized (OrdersHandler.class) {
                Path ordersFile = DATA_DIR.resolve("orders.json");
                if (!Files.exists(ordersFile)) {
                    sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"Order not found\"}");
                    return;
                }
                String json = Files.readString(ordersFile, StandardCharsets.UTF_8);
                String order = findJsonArrayObject(json, "id", orderId);
                if (order == null) {
                    sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"Order not found\"}");
                    return;
                }
                updatedOrder = replaceJsonStringField(order, "status", newStatus);
                Files.writeString(ordersFile, replaceJsonArrayObject(json, order, updatedOrder), StandardCharsets.UTF_8);
            }

            // Update status in Supabase if configured
            Map<String, String> cfg = getSupabaseConfig();
            if (cfg.containsKey("url") && cfg.containsKey("key")) {
                try {
                    HttpRequest req = withSupabaseApiKey(HttpRequest.newBuilder(), cfg.get("key"))
                            .uri(URI.create(cfg.get("url") + "/rest/v1/orders?id=eq."
                                    + java.net.URLEncoder.encode(orderId, StandardCharsets.UTF_8)))
                            .header("Content-Type", "application/json")
                            .method("PATCH", HttpRequest.BodyPublishers.ofString(
                                    "{\"status\":\"" + escapeJson(newStatus) + "\"}", StandardCharsets.UTF_8))
                            .timeout(Duration.ofSeconds(8))
                            .build();
                    httpClient.sendAsync(req, HttpResponse.BodyHandlers.ofString());
                } catch (Exception ex) {
                    System.err.println("Order status update was saved locally, but Supabase sync could not start: " + ex.getMessage());
                }
            }

            String emailStatus = "SKIPPED";
            String buyerEmail = extractJsonField(updatedOrder, "buyerEmail");
            if (buyerEmail != null && buyerEmail.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
                if (isSmtpConfigured()) {
                    emailStatus = "QUEUED";
                    final String recipient = buyerEmail;
                    final String finalOrderId = orderId;
                    final String finalStatus = newStatus;
                    final String buyerName = extractJsonField(updatedOrder, "buyerName");
                    final String gemName = extractJsonField(updatedOrder, "gemName");
                    final String tracking = extractJsonField(updatedOrder, "trackingNumber");
                    Thread.startVirtualThread(() -> {
                        String subject = "Order update " + finalOrderId + " | Shree Karthik Science of Astrology";
                        String text = "Dear " + emailValue(buyerName, "Customer") + ",\n\n"
                                + "Your gemstone order " + finalOrderId + " has been updated.\n"
                                + "Gemstone: " + emailValue(gemName, "Gemstone order") + "\n"
                                + "Current status: " + finalStatus
                                + (tracking == null || tracking.isBlank() ? "" : "\nCourier / tracking: " + tracking)
                                + "\n\nShree Karthik Science of Astrology";
                        String html = buildOrderStatusHtml(finalOrderId, buyerName, gemName, finalStatus, tracking);
                        if (!sendSmtpEmail(recipient, subject, text, html, null)) {
                            System.err.println("Could not email order status update to " + recipient + " for " + finalOrderId + ".");
                        }
                    });
                } else {
                    emailStatus = "NOT_CONFIGURED";
                }
            }
            String response = String.format("{\"success\":true,\"orderId\":\"%s\",\"status\":\"%s\",\"emailStatus\":\"%s\"}",
                    escapeJson(orderId), escapeJson(newStatus), emailStatus);
            sendJsonResponse(exchange, 200, response);
        }
    }

    static class DeleteOrderHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"success\":false,\"error\":\"Unauthorized. Admin authentication required.\"}");
                return;
            }
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 405, "{\"success\":false,\"error\":\"Method Not Allowed\"}");
                return;
            }
            String orderId = extractJsonField(readRequestBody(exchange), "orderId");
            if (isBlank(orderId)) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"orderId is required\"}");
                return;
            }

            Path ordersFile = DATA_DIR.resolve("orders.json");
            synchronized (OrdersHandler.class) {
                if (!Files.exists(ordersFile)) {
                    sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"Order not found\"}");
                    return;
                }
                String ordersJson = Files.readString(ordersFile, StandardCharsets.UTF_8);
                String order = findJsonArrayObject(ordersJson, "id", orderId);
                if (order == null) {
                    sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"Order not found\"}");
                    return;
                }

                Map<String, String> cfg = getSupabaseConfig();
                if (cfg.containsKey("url") && cfg.containsKey("key")) {
                    try {
                        String databaseKey = cfg.get("serviceKey");
                        if (isBlank(databaseKey)) databaseKey = cfg.get("key");
                        HttpRequest request = withSupabaseApiKey(HttpRequest.newBuilder(), databaseKey)
                                .uri(URI.create(cfg.get("url") + "/rest/v1/orders?id=eq."
                                        + java.net.URLEncoder.encode(orderId, StandardCharsets.UTF_8)))
                                .header("Prefer", "return=representation")
                                .DELETE()
                                .timeout(Duration.ofSeconds(8))
                                .build();
                        HttpResponse<String> dbResponse = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                        if (dbResponse.statusCode() < 200 || dbResponse.statusCode() >= 300) {
                            sendJsonResponse(exchange, 502, "{\"success\":false,\"error\":\"The order could not be deleted from the cloud database. No local deletion was made.\"}");
                            return;
                        }
                    } catch (InterruptedException ex) {
                        Thread.currentThread().interrupt();
                        sendJsonResponse(exchange, 502, "{\"success\":false,\"error\":\"Cloud database deletion was interrupted. No local deletion was made.\"}");
                        return;
                    } catch (Exception ex) {
                        System.err.println("Could not delete order from Supabase: " + ex.getMessage());
                        sendJsonResponse(exchange, 502, "{\"success\":false,\"error\":\"The order could not be deleted from the cloud database. No local deletion was made.\"}");
                        return;
                    }
                }

                Files.writeString(ordersFile, removeJsonArrayObject(ordersJson, orderId), StandardCharsets.UTF_8);
            }
            sendJsonResponse(exchange, 200, "{\"success\":true,\"orderId\":\"" + escapeJson(orderId) + "\"}");
        }
    }

    /**
     * GET /api/email-dispatches (Protected)
     */
    static class EmailDispatchesHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"error\":\"Unauthorized\"}");
                return;
            }

            Path dispatchesFile = DATA_DIR.resolve("email_dispatches.json");
            if (Files.exists(dispatchesFile)) {
                sendJsonResponse(exchange, 200, Files.readString(dispatchesFile, StandardCharsets.UTF_8));
            } else {
                sendJsonResponse(exchange, 200, "[]");
            }
        }
    }

    /**
     * GET /api/gemstones (Public)
     */
    static class GemstonesHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }

            Path gemFile = DATA_DIR.resolve("gemstones.json");
            if (Files.exists(gemFile)) {
                String content = Files.readString(gemFile, StandardCharsets.UTF_8);
                sendJsonResponse(exchange, 200, content);
            } else {
                sendJsonResponse(exchange, 200, "[]");
            }
        }
    }

    /**
     * POST /api/gemstones/create (Protected)
     */
    static class CreateGemstoneHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"success\":false,\"error\":\"Unauthorized. Admin authentication required.\"}");
                return;
            }
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 405, "{\"error\":\"Method Not Allowed\"}");
                return;
            }

            String body = readRequestBody(exchange);
            String gemId = extractJsonField(body, "id");
            String name = extractJsonField(body, "name");
            String description = extractJsonField(body, "description");
            String priceStr = extractNumericJsonField(body, "priceINR");
            String inStockStr = extractJsonField(body, "inStock");

            if (gemId == null || gemId.isBlank() || name == null || name.isBlank()
                    || description == null || description.isBlank()) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Gemstone id, name, and description are required\"}");
                return;
            }
            gemId = gemId.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9-]", "-").replaceAll("-+", "-");

            String price;
            try {
                price = normalizeGemstonePrice(priceStr);
            } catch (Exception ex) {
                price = null;
            }
            if (price == null) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"A positive numeric INR price is required\"}");
                return;
            }

            synchronized (GemstonesHandler.class) {
                Path gemFile = DATA_DIR.resolve("gemstones.json");
                String json = Files.exists(gemFile) ? Files.readString(gemFile, StandardCharsets.UTF_8).trim() : "[]";
                Pattern idPattern = Pattern.compile("\"id\"\\s*:\\s*\"" + Pattern.quote(gemId) + "\"");
                if (idPattern.matcher(json).find()) {
                    sendJsonResponse(exchange, 409, "{\"success\":false,\"error\":\"A gemstone with this ID already exists\"}");
                    return;
                }

                String entry = String.format(Locale.ROOT,
                    "{\n    \"id\":\"%s\",\n    \"name\":\"%s\",\n    \"description\":\"%s\",\n    \"priceINR\":%s,\n    \"inStock\":%s\n  }",
                    escapeJson(gemId), escapeJson(name), escapeJson(description), price,
                    inStockStr == null || Boolean.parseBoolean(inStockStr)
                );

                if (json.startsWith("[") && json.endsWith("]")) {
                    String inner = json.substring(1, json.length() - 1).trim();
                    String updated = inner.isEmpty() ? "[\n  " + entry + "\n]" : "[\n  " + entry + ",\n" + inner + "\n]";
                    Files.writeString(gemFile, updated, StandardCharsets.UTF_8);
                }
            }

            syncGemstoneToSupabase(gemId, price, inStockStr);
            sendJsonResponse(exchange, 201, "{\"success\":true,\"id\":\"" + escapeJson(gemId) + "\",\"message\":\"Gemstone added successfully\"}");
        }
    }

    /**
     * POST /api/gemstones/update (Protected)
     */
    static class UpdateGemstoneHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"error\":\"Unauthorized. Admin authentication required.\"}");
                return;
            }

            String body = readRequestBody(exchange);
            String gemId = extractJsonField(body, "id");
            String priceInrStr = extractNumericJsonField(body, "priceINR");
            String name = extractJsonField(body, "name");
            String description = extractJsonField(body, "description");
            String inStockStr = extractJsonField(body, "inStock");

            String price;
            try {
                price = normalizeGemstonePrice(priceInrStr);
            } catch (Exception ex) {
                price = null;
            }
            if (isBlank(gemId) || isBlank(name) || isBlank(description) || price == null || inStockStr == null) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Gemstone ID, name, description, positive numeric price, and stock status are required\"}");
                return;
            }

            synchronized (GemstonesHandler.class) {
                Path gemFile = DATA_DIR.resolve("gemstones.json");
                if (!Files.exists(gemFile)) {
                    sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"Gemstone catalog not found\"}");
                    return;
                }
                String json = Files.readString(gemFile, StandardCharsets.UTF_8);
                String gem = findJsonArrayObject(json, "id", gemId);
                if (gem == null) {
                    sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"Gemstone ID not found\"}");
                    return;
                }
                String updatedGem = replaceJsonValue(gem, "name", quoteJsonString(name));
                updatedGem = replaceJsonValue(updatedGem, "description", quoteJsonString(description));
                updatedGem = replaceJsonValue(updatedGem, "priceINR", price);
                updatedGem = replaceJsonValue(updatedGem, "inStock", Boolean.toString(Boolean.parseBoolean(inStockStr)));
                Files.writeString(gemFile, replaceJsonArrayObject(json, gem, updatedGem), StandardCharsets.UTF_8);
            }

            // Also mirror update to Supabase table
            syncGemstoneToSupabase(gemId, price, inStockStr);

            sendJsonResponse(exchange, 200, "{\"success\":true,\"message\":\"Gemstone price and stock updated successfully in INR.\"}");
        }
    }

    /**
     * POST /api/gemstones/delete (Protected)
     */
    static class DeleteGemstoneHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"success\":false,\"error\":\"Unauthorized. Admin authentication required.\"}");
                return;
            }
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 405, "{\"success\":false,\"error\":\"Method Not Allowed\"}");
                return;
            }

            String gemId = extractJsonField(readRequestBody(exchange), "id");
            if (isBlank(gemId)) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Gemstone ID is required\"}");
                return;
            }

            Map<String, String> cfg = getSupabaseConfig();
            boolean cloudConfigured = cfg.containsKey("url") && cfg.containsKey("key")
                    && !isBlank(cfg.get("url")) && !isBlank(cfg.get("key"));
            String databaseKey = cfg.get("serviceKey");
            if (!cloudConfigured) {
                sendJsonResponse(exchange, 503, "{\"success\":false,\"error\":\"Supabase is not configured. The local catalog was not changed.\"}");
                return;
            }
            if (isBlank(databaseKey)) {
                sendJsonResponse(exchange, 503, "{\"success\":false,\"error\":\"A server-side Supabase service-role key is required. The local catalog was not changed.\"}");
                return;
            }

            boolean cloudDeleted = false;
            try {
                String encodedGemId = java.net.URLEncoder.encode(gemId, StandardCharsets.UTF_8);
                HttpRequest request = withSupabaseApiKey(HttpRequest.newBuilder(), databaseKey)
                        .uri(URI.create(cfg.get("url") + "/rest/v1/gemstones?id=eq." + encodedGemId))
                        .header("Prefer", "return=representation")
                        .DELETE()
                        .timeout(Duration.ofSeconds(8))
                        .build();
                HttpResponse<String> dbResponse = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (dbResponse.statusCode() < 200 || dbResponse.statusCode() >= 300) {
                    System.err.println("Could not delete gemstone from Supabase: " + dbResponse.statusCode()
                            + " " + dbResponse.body());
                    String errorCode = extractJsonField(dbResponse.body(), "code");
                    String errorMessage = extractJsonField(dbResponse.body(), "message");
                    String errorHint = extractJsonField(dbResponse.body(), "hint");
                    StringBuilder detail = new StringBuilder("Supabase returned HTTP ")
                            .append(dbResponse.statusCode());
                    if (!isBlank(errorCode)) detail.append(" (").append(errorCode).append(")");
                    if (!isBlank(errorMessage)) detail.append(": ").append(errorMessage);
                    if (!isBlank(errorHint)) detail.append(" Hint: ").append(errorHint);
                    if ("42501".equals(errorCode)) {
                        detail.append(". Grant DELETE on public.gemstones to service_role.");
                    } else if ("PGRST205".equals(errorCode)) {
                        detail.append(". The configured project cannot find public.gemstones. Verify the Supabase project URL in Admin settings, run supabase_schema.sql in that project's SQL Editor, then run NOTIFY pgrst, 'reload schema'; and retry after the table appears in the REST API.");
                    } else {
                        detail.append(". The local catalog was not changed.");
                    }
                    sendJsonResponse(exchange, 502, "{\"success\":false,\"error\":\""
                            + escapeJson(detail.toString()) + "\"}");
                    return;
                }
                cloudDeleted = findJsonArrayObject(dbResponse.body(), "id", gemId) != null;
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                sendJsonResponse(exchange, 502, "{\"success\":false,\"error\":\"Supabase cloud deletion was interrupted. The local catalog was not changed.\"}");
                return;
            } catch (Exception ex) {
                System.err.println("Could not delete gemstone from Supabase: " + ex.getMessage());
                sendJsonResponse(exchange, 502, "{\"success\":false,\"error\":\"Supabase cloud deletion failed. The local catalog was not changed.\"}");
                return;
            }

            boolean localDeleted = false;
            synchronized (GemstonesHandler.class) {
                Path gemFile = DATA_DIR.resolve("gemstones.json");
                String catalogJson = Files.exists(gemFile)
                        ? Files.readString(gemFile, StandardCharsets.UTF_8) : "[]";
                localDeleted = findJsonArrayObject(catalogJson, "id", gemId) != null;
                if (localDeleted) {
                    Files.writeString(gemFile, removeJsonArrayObject(catalogJson, gemId), StandardCharsets.UTF_8);
                }
            }

            String message = cloudDeleted
                    ? "Gemstone deleted from Supabase and the local catalog."
                    : "Gemstone was already absent from Supabase and has been removed from the local catalog.";
            String response = "{\"success\":true,\"cloudConfigured\":true"
                    + ",\"cloudSynced\":true"
                    + ",\"cloudDeleted\":" + cloudDeleted
                    + ",\"cloudAlreadyAbsent\":" + !cloudDeleted
                    + ",\"localDeleted\":" + localDeleted
                    + ",\"id\":\"" + escapeJson(gemId) + "\",\"message\":\""
                    + escapeJson(message) + "\"}";
            sendJsonResponse(exchange, 200, response);
        }
    }

    /**
     * POST /api/contact (Public)
     */
    static class ContactInquiryHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 405, "{\"error\":\"Method Not Allowed\"}");
                return;
            }

            String body = readRequestBody(exchange).trim();
            String name = extractJsonField(body, "name");
            String email = extractJsonField(body, "email");
            String phone = extractJsonField(body, "phone");
            String message = extractJsonField(body, "message");
            if (!isJsonObject(body) || isBlank(name) || isBlank(email) || isBlank(phone) || isBlank(message)
                    || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Valid name, email, phone, and message fields are required.\"}");
                return;
            }

            synchronized (ContactInquiryHandler.class) {
                Path inqFile = DATA_DIR.resolve("inquiries.json");
                if (Files.exists(inqFile)) {
                    String existing = Files.readString(inqFile, StandardCharsets.UTF_8).trim();
                    String inquiries = extractInquiryArray(existing);
                    if (inquiries == null) {
                        sendJsonResponse(exchange, 500, "{\"success\":false,\"error\":\"Inquiry storage is invalid; the message was not saved.\"}");
                        return;
                    }
                    String inner = inquiries.substring(1, inquiries.length() - 1).trim();
                    String updated = inner.isEmpty()
                            ? "[\n  " + body + "\n]"
                            : "[\n  " + inner + ",\n  " + body + "\n]";
                    Files.writeString(inqFile, updated, StandardCharsets.UTF_8);
                } else {
                    Files.writeString(inqFile, "[\n  " + body + "\n]", StandardCharsets.UTF_8);
                }
            }

            String service = extractJsonField(body, "service");
            String subject = "Website contact inquiry — " + name;
            String emailBody = "New contact inquiry received from the website.\n\n"
                    + "Name: " + name + "\n"
                    + "Email: " + email + "\n"
                    + "Phone: " + phone + "\n"
                    + "Service of interest: " + (service == null ? "Not specified" : service) + "\n\n"
                    + "Message:\n" + message + "\n";
            String submittedAt = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss z").format(new Date());
            String htmlBody = buildContactAdminHtml(name, email, phone, service, message, submittedAt);
            String customerSubject = "We received your inquiry | Shree Karthik Science of Astrology";
            String customerBody = "Dear " + name + ",\n\n"
                    + "Thank you for contacting Shree Karthik Science of Astrology. We have received your inquiry"
                    + (service == null || service.isBlank() ? "." : " about " + service + ".")
                    + "\nOur team will review your message and get back to you.\n\n"
                    + "If your request is urgent, contact us at shreekarthikscienceofastrology@gmail.com or +91 96553 75550.\n\n"
                    + "Shree Karthik Science of Astrology";
            String customerHtmlBody = buildContactCustomerHtml(name, service);
            String smtpHost = getConfigValue("SMTP_HOST", "");
            String smtpUser = getConfigValue("SMTP_USER", "");
            String smtpPassword = getConfigValue("SMTP_PASSWORD", "");
            boolean smtpConfigured = smtpHost != null && !smtpHost.isBlank()
                    && smtpUser != null && !smtpUser.isBlank()
                    && smtpPassword != null && !smtpPassword.isBlank();
            String emailStatus = smtpConfigured
                    ? (sendSmtpEmail(NOTIFICATION_EMAIL, subject, emailBody, htmlBody, email) ? "SENT" : "FAILED")
                    : "NOT_CONFIGURED";
            String customerEmailStatus = smtpConfigured
                    ? (sendSmtpEmail(email, customerSubject, customerBody, customerHtmlBody, null) ? "SENT" : "FAILED")
                    : "NOT_CONFIGURED";
            if (!"SENT".equals(emailStatus) || !"SENT".equals(customerEmailStatus)) {
                System.err.println("Contact inquiry saved. Email statuses — admin: " + emailStatus
                        + ", sender confirmation: " + customerEmailStatus + ".");
            }
            String response = String.format(
                    "{\"success\":true,\"saved\":true,\"emailStatus\":\"%s\",\"customerEmailStatus\":\"%s\",\"message\":\"%s\"}",
                    emailStatus,
                    customerEmailStatus,
                    "Your message was saved. Admin notification: " + emailStatus + "; sender confirmation: " + customerEmailStatus + ".");
            sendJsonResponse(exchange, 200, response);
        }
    }

    /**
     * GET /api/supabase/config & POST /api/supabase/config
     */
    static class SupabaseConfigHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }

            if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                if (!isAuthenticated(exchange)) {
                    sendJsonResponse(exchange, 401, "{\"error\":\"Unauthorized\"}");
                    return;
                }
                Map<String, String> cfg = getSupabaseConfig();
                boolean configured = cfg.containsKey("url") && cfg.containsKey("key") && !cfg.get("url").isBlank();
                String maskedKey = cfg.containsKey("key") && cfg.get("key").length() > 8
                        ? cfg.get("key").substring(0, 6) + "..." + cfg.get("key").substring(cfg.get("key").length() - 4)
                        : "";
                String res = String.format(
                    "{\"configured\":%b,\"supabaseUrl\":\"%s\",\"maskedKey\":\"%s\",\"hasKey\":%b,\"hasServiceRoleKey\":%b}",
                    configured,
                    cfg.getOrDefault("url", ""),
                    maskedKey,
                    cfg.containsKey("key") && !cfg.get("key").isBlank(),
                    cfg.containsKey("serviceKey") && !cfg.get("serviceKey").isBlank()
                );
                sendJsonResponse(exchange, 200, res);
                return;
            }

            if ("POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                if (!isAuthenticated(exchange)) {
                    sendJsonResponse(exchange, 401, "{\"error\":\"Unauthorized\"}");
                    return;
                }

                String body = readRequestBody(exchange);
                String url = extractJsonField(body, "supabaseUrl");
                String key = extractJsonField(body, "supabaseKey");
                String serviceKey = extractJsonField(body, "supabaseServiceKey");

                if (url == null || key == null) {
                    sendJsonResponse(exchange, 400, "{\"error\":\"supabaseUrl and supabaseKey are required\"}");
                    return;
                }

                Path cfgFile = DATA_DIR.resolve("supabase_config.json");
                Map<String, String> existingConfig = getSupabaseConfig();
                if (serviceKey == null || serviceKey.isBlank()) {
                    serviceKey = existingConfig.getOrDefault("serviceKey", "");
                }
                String saved = String.format(
                    "{\n  \"supabaseUrl\":\"%s\",\n  \"supabaseKey\":\"%s\",\n  \"supabaseServiceKey\":\"%s\",\n  \"updatedAt\":\"%s\"\n}",
                    escapeJson(url.trim().replaceAll("/+$", "")),
                    escapeJson(key.trim()),
                    escapeJson(serviceKey != null ? serviceKey.trim() : ""),
                    new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'").format(new Date())
                );
                Files.writeString(cfgFile, saved, StandardCharsets.UTF_8);

                sendJsonResponse(exchange, 200, "{\"success\":true,\"message\":\"Supabase database configuration saved successfully\"}");
                return;
            }

            sendJsonResponse(exchange, 405, "{\"error\":\"Method Not Allowed\"}");
        }
    }

    /**
     * POST /api/supabase/test
     * Tests connectivity to Supabase project
     */
    static class SupabaseTestHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"error\":\"Unauthorized\"}");
                return;
            }

            Map<String, String> cfg = getSupabaseConfig();
            String url = cfg.get("url");
            String key = cfg.get("key");

            if (key != null && (key.toLowerCase().contains("mock") || key.toLowerCase().contains("placeholder") || key.toLowerCase().contains("example"))) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"A placeholder Supabase API key is configured. Enter the real project key.\"}");
                return;
            }

            if (url == null || key == null || url.isBlank() || key.isBlank()) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Supabase URL and API Key are not configured yet.\"}");
                return;
            }

            try {
                // Lightweight ping against rest/v1/gemstones or root REST endpoint
                HttpRequest req = withSupabaseApiKey(HttpRequest.newBuilder(), key)
                        .uri(URI.create(url + "/rest/v1/gemstones?select=id&limit=1"))
                        .GET()
                        .timeout(Duration.ofSeconds(6))
                        .build();

                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() == 200) {
                    sendJsonResponse(exchange, 200, "{\"success\":true,\"message\":\"Connected to Supabase successfully! Table public.gemstones is reachable.\",\"statusCode\":200}");
                } else if (resp.statusCode() == 404 || resp.body().contains("relation \"public.gemstones\" does not exist")) {
                    sendJsonResponse(exchange, 200, "{\"success\":true,\"message\":\"Connected to Supabase project! Note: public.gemstones table not created yet. Please execute supabase_schema.sql in your Supabase SQL editor.\",\"statusCode\":200,\"needsMigration\":true}");
                } else {
                    sendJsonResponse(exchange, 200, String.format("{\"success\":false,\"statusCode\":%d,\"message\":\"Supabase responded with code %d: %s\"}", resp.statusCode(), resp.statusCode(), escapeJson(resp.body())));
                }
            } catch (Exception ex) {
                sendJsonResponse(exchange, 200, "{\"success\":false,\"error\":\"Connection failed: " + escapeJson(ex.getMessage()) + "\"}");
            }
        }
    }

    /**
     * POST /api/supabase/sync
     * Syncs local gemstones and orders to Supabase
     */
    static class SupabaseSyncHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 204, "");
                return;
            }
            if (!isAuthenticated(exchange)) {
                sendJsonResponse(exchange, 401, "{\"error\":\"Unauthorized\"}");
                return;
            }

            Map<String, String> cfg = getSupabaseConfig();
            String url = cfg.get("url");
            String key = cfg.get("key");

            if (url == null || key == null || url.isBlank() || key.isBlank()) {
                sendJsonResponse(exchange, 400, "{\"error\":\"Supabase is not configured yet.\"}");
                return;
            }

            try {
                Path gemFile = DATA_DIR.resolve("gemstones.json");
                if (Files.exists(gemFile)) {
                    String gemJson = Files.readString(gemFile, StandardCharsets.UTF_8);
                    
                    HttpRequest req = withSupabaseApiKey(HttpRequest.newBuilder(), key)
                            .uri(URI.create(url + "/rest/v1/gemstones"))
                            .header("Content-Type", "application/json")
                            .header("Prefer", "resolution=merge-duplicates")
                            .POST(HttpRequest.BodyPublishers.ofString(gemJson, StandardCharsets.UTF_8))
                            .timeout(Duration.ofSeconds(10))
                            .build();

                    HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                    sendJsonResponse(exchange, 200, "{\"success\":true,\"message\":\"Catalog synced with Supabase REST API (HTTP " + resp.statusCode() + ")\"}");
                } else {
                    sendJsonResponse(exchange, 404, "{\"error\":\"No local gemstones.json found to sync\"}");
                }
            } catch (Exception ex) {
                sendJsonResponse(exchange, 500, "{\"error\":\"Sync error: " + escapeJson(ex.getMessage()) + "\"}");
            }
        }
    }

    // =========================================================================
    // Static File Serving
    // =========================================================================

    static class StaticFileHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String rawPath = exchange.getRequestURI().getPath();
            String path = URLDecoder.decode(rawPath, StandardCharsets.UTF_8);

            if (path == null || path.isEmpty()) path = "/";

            // 1. Canonical Redirect: Clean endpoints without .html extension in the URL bar
            if (path.endsWith(".html")) {
                String cleanPath = path.substring(0, path.length() - 5);
                if (cleanPath.equals("/index") || cleanPath.isEmpty()) cleanPath = "/";
                exchange.getResponseHeaders().set("Location", cleanPath);
                exchange.sendResponseHeaders(301, -1);
                exchange.close();
                return;
            }

            // 2. Clean endpoint routing to underlying HTML files
            if (path.equals("/")) {
                path = "/index.html";
            } else if (path.equals("/admin")) {
                exchange.getResponseHeaders().set("Location", "/updates");
                exchange.sendResponseHeaders(301, -1);
                exchange.close();
                return;
            } else if (path.equals("/updates")) {
                path = "/admin.html";
            } else if (!path.contains(".")) {
                if (Files.exists(ROOT_DIR.resolve(path.substring(1) + ".html"))) {
                    path += ".html";
                }
            }

            Path targetFile = ROOT_DIR.resolve(path.substring(1)).normalize();

            // Prevent path traversal
            if (!targetFile.startsWith(ROOT_DIR) || !Files.exists(targetFile) || Files.isDirectory(targetFile)) {
                String notFound = "<html><head><title>404 Not Found</title></head><body style='font-family:Arial;text-align:center;padding:50px;'><h1>404 - Page Not Found</h1><p><a href='/'>Return to Home</a></p></body></html>";
                byte[] bytes = notFound.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "text/html; charset=UTF-8");
                exchange.sendResponseHeaders(404, bytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
                return;
            }

            String contentType = getMimeType(targetFile.getFileName().toString());
            exchange.getResponseHeaders().set("Content-Type", contentType);

            if (path.startsWith("/css/") || path.startsWith("/js/") || path.startsWith("/images/")) {
                exchange.getResponseHeaders().set("Cache-Control", "public, max-age=3600");
            } else {
                exchange.getResponseHeaders().set("Cache-Control", "no-cache, must-revalidate");
            }

            long length = Files.size(targetFile);
            exchange.sendResponseHeaders(200, length);
            try (OutputStream os = exchange.getResponseBody();
                 InputStream is = Files.newInputStream(targetFile)) {
                is.transferTo(os);
            }
        }

        private String getMimeType(String filename) {
            String lower = filename.toLowerCase();
            if (lower.endsWith(".html")) return "text/html; charset=UTF-8";
            if (lower.endsWith(".css")) return "text/css; charset=UTF-8";
            if (lower.endsWith(".js")) return "application/javascript; charset=UTF-8";
            if (lower.endsWith(".json")) return "application/json; charset=UTF-8";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".ico")) return "image/x-icon";
            if (lower.endsWith(".webp")) return "image/webp";
            if (lower.endsWith(".woff2")) return "font/woff2";
            if (lower.endsWith(".woff")) return "font/woff";
            if (lower.endsWith(".ttf")) return "font/ttf";
            return "application/octet-stream";
        }
    }

    // =========================================================================
    // Utilities
    // =========================================================================

    private static String quoteJsonString(String value) {
        return "\"" + escapeJson(value == null ? "" : value) + "\"";
    }

    private static String replaceJsonStringField(String json, String field, String value) {
        return replaceJsonValue(json, field, quoteJsonString(value));
    }

    private static String replaceJsonValue(String json, String field, String value) {
        Pattern pattern = Pattern.compile("\"" + Pattern.quote(field)
                + "\"\\s*:\\s*(?:\"(?:\\\\.|[^\"\\\\])*\"|[^,}\\]]+)");
        Matcher matcher = pattern.matcher(json);
        String replacement = "\"" + field + "\":" + value;
        if (matcher.find()) {
            return matcher.replaceFirst(Matcher.quoteReplacement(replacement));
        }
        int closingBrace = json.lastIndexOf('}');
        if (closingBrace < 0) return json;
        String prefix = json.substring(0, closingBrace).trim();
        return prefix + ",\"" + field + "\":" + value + json.substring(closingBrace);
    }

    private static List<String> getJsonArrayObjects(String json) {
        List<String> objects = new ArrayList<>();
        if (json == null) return objects;
        int objectStart = -1;
        int depth = 0;
        boolean inString = false;
        boolean escaped = false;
        for (int i = 0; i < json.length(); i++) {
            char current = json.charAt(i);
            if (inString) {
                if (escaped) escaped = false;
                else if (current == '\\') escaped = true;
                else if (current == '"') inString = false;
                continue;
            }
            if (current == '"') {
                inString = true;
            } else if (current == '{') {
                if (depth == 0) objectStart = i;
                depth++;
            } else if (current == '}' && depth > 0) {
                depth--;
                if (depth == 0 && objectStart >= 0) {
                    objects.add(json.substring(objectStart, i + 1));
                    objectStart = -1;
                }
            }
        }
        return objects;
    }

    private static String findJsonArrayObject(String json, String field, String value) {
        for (String object : getJsonArrayObjects(json)) {
            if (value.equals(extractJsonField(object, field))) return object;
        }
        return null;
    }

    private static String replaceJsonArrayObject(String json, String previous, String updated) {
        int index = json.indexOf(previous);
        if (index < 0) return json;
        return json.substring(0, index) + updated + json.substring(index + previous.length());
    }

    private static String removeJsonArrayObject(String json, String id) {
        List<String> retained = new ArrayList<>();
        for (String object : getJsonArrayObjects(json)) {
            if (!id.equals(extractJsonField(object, "id"))) retained.add(object);
        }
        return "[\n" + String.join(",\n", retained) + "\n]";
    }

    private static String extractNumericJsonField(String json, String field) {
        if (json == null) return null;
        Pattern pattern = Pattern.compile("\"" + Pattern.quote(field)
                + "\"\\s*:\\s*(-?(?:0|[1-9]\\d*)(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)(?=\\s*[,}\\]])");
        Matcher matcher = pattern.matcher(json);
        return matcher.find() ? matcher.group(1) : null;
    }

    private static String normalizeGemstonePrice(String value) {
        if (value == null || !value.matches("-?(?:0|[1-9]\\d*)(?:\\.\\d+)?(?:[eE][+-]?\\d+)?")) {
            return null;
        }
        java.math.BigDecimal price = new java.math.BigDecimal(value);
        return price.signum() > 0 ? price.stripTrailingZeros().toPlainString() : null;
    }

    private static String extractJsonField(String json, String field) {
        if (json == null) return null;
        // 1. Quoted string match (handles commas, spaces, symbols inside quotes)
        Pattern pQuoted = Pattern.compile("\"" + Pattern.quote(field)
                + "\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
        Matcher mQuoted = pQuoted.matcher(json);
        if (mQuoted.find()) return unescapeJsonString(mQuoted.group(1)).trim();

        // 2. Unquoted value match (numbers, booleans)
        Pattern pUnquoted = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*([^,\\r\\n}\\]]+)");
        Matcher mUnquoted = pUnquoted.matcher(json);
        if (mUnquoted.find()) {
            String value = mUnquoted.group(1).trim();
            return "null".equalsIgnoreCase(value) ? null : value;
        }

        return null;
    }

    private static String unescapeJsonString(String value) {
        StringBuilder result = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char current = value.charAt(i);
            if (current != '\\' || i + 1 >= value.length()) {
                result.append(current);
                continue;
            }
            char escaped = value.charAt(++i);
            switch (escaped) {
                case '"', '\\', '/' -> result.append(escaped);
                case 'b' -> result.append('\b');
                case 'f' -> result.append('\f');
                case 'n' -> result.append('\n');
                case 'r' -> result.append('\r');
                case 't' -> result.append('\t');
                case 'u' -> {
                    if (i + 4 >= value.length()) {
                        throw new IllegalArgumentException("Invalid Unicode escape in JSON string.");
                    }
                    result.append((char) Integer.parseInt(value.substring(i + 1, i + 5), 16));
                    i += 4;
                }
                default -> throw new IllegalArgumentException("Invalid escape in JSON string.");
            }
        }
        return result.toString();
    }

    private static boolean isJsonObject(String json) {
        return json != null && json.startsWith("{") && json.endsWith("}");
    }

    private static String extractInquiryArray(String json) {
        int arrayStart;
        if (json.startsWith("[")) {
            arrayStart = 0;
        } else if (json.startsWith("{")) {
            Matcher valueMatcher = Pattern.compile("\"value\"\\s*:\\s*\\[").matcher(json);
            if (!valueMatcher.find()) return null;
            arrayStart = valueMatcher.end() - 1;
        } else {
            return null;
        }

        int depth = 0;
        boolean inString = false;
        boolean escaped = false;
        for (int i = arrayStart; i < json.length(); i++) {
            char current = json.charAt(i);
            if (inString) {
                if (escaped) {
                    escaped = false;
                } else if (current == '\\') {
                    escaped = true;
                } else if (current == '"') {
                    inString = false;
                }
                continue;
            }
            if (current == '"') {
                inString = true;
            } else if (current == '[') {
                depth++;
            } else if (current == ']') {
                depth--;
                if (depth == 0) return json.substring(arrayStart, i + 1);
                if (depth < 0) return null;
            }
        }
        return null;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static String escapeJson(String raw) {
        if (raw == null) return "";
        return raw.replace("\\", "\\\\")
                  .replace("\"", "\\\"")
                  .replace("\b", "\\b")
                  .replace("\f", "\\f")
                  .replace("\n", "\\n")
                  .replace("\r", "\\r")
                  .replace("\t", "\\t");
    }
}
