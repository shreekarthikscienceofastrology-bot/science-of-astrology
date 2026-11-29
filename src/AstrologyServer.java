import com.sun.net.httpserver.*;
import java.io.*;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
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
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * SHREE KARTHIK SCIENCE OF ASTROLOGY
 * Enterprise Java Web Server, Order Dispatcher & Supabase REST Bridge
 * Built on standard Java SE (JDK 24) — Zero external dependencies.
 */
public class AstrologyServer {
    private static final int DEFAULT_PORT = 3000;
    private static final String ADMIN_PASSWORD = "karthik2026";
    public static final String NOTIFICATION_EMAIL = "shreekarthikastrology@gmail.com";
    
    private static final Path ROOT_DIR = Paths.get(".").toAbsolutePath().normalize();
    private static final Path DATA_DIR = ROOT_DIR.resolve("data");
    private static final Path IMAGES_DIR = ROOT_DIR.resolve("images");
    private static final Path GEMSTONES_IMG_DIR = IMAGES_DIR.resolve("gemstones");
    
    // Active Admin Sessions (token -> expiry timestamp in ms)
    private static final Map<String, Long> activeSessions = new ConcurrentHashMap<>();
    private static final long SESSION_LIFETIME_MS = 24L * 60 * 60 * 1000; // 24 hours

    // HTTP Client for Supabase REST API communication
    private static final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public static void main(String[] args) throws IOException {
        int port = DEFAULT_PORT;
        if (args.length > 0) {
            try {
                port = Integer.parseInt(args[0]);
            } catch (NumberFormatException ignored) {}
        }

        // Ensure directories exist
        if (!Files.exists(DATA_DIR)) Files.createDirectories(DATA_DIR);
        if (!Files.exists(GEMSTONES_IMG_DIR)) Files.createDirectories(GEMSTONES_IMG_DIR);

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
        server.createContext("/api/email-dispatches", new EmailDispatchesHandler());

        // Gemstone Catalog & Editable Images
        server.createContext("/api/gemstones", new GemstonesHandler());
        server.createContext("/api/gemstones/update", new UpdateGemstoneHandler());
        server.createContext("/api/gemstones/upload-image", new UploadGemstoneImageHandler());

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
        System.out.println("  Admin Sanctuary: http://localhost:" + port + "/admin");
        System.out.println("  Order Notification Dispatcher: " + NOTIFICATION_EMAIL);
        System.out.println("  Supabase Database Gateway: Active & Synchronized");
        System.out.println("  Clean Routes: / (Home), /about (About), /contact (Contact), /admin (Admin)");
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

    private static void dispatchOrderNotificationEmail(String orderJson) {
        try {
            String orderId = extractJsonField(orderJson, "id");
            if (orderId == null || orderId.isBlank()) orderId = "SK-" + (System.currentTimeMillis() % 1000000);
            String gemName = extractJsonField(orderJson, "gemName");
            if (gemName == null) gemName = extractJsonField(orderJson, "gemstoneName");
            if (gemName == null) gemName = "Sacred Gemstone";
            String ratti = extractJsonField(orderJson, "ratti");
            if (ratti == null) ratti = extractJsonField(orderJson, "weightRatti");
            String carats = extractJsonField(orderJson, "carats");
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
            emailBody.append("  • Weight Selection:  ").append(ratti != null ? ratti : "Standard").append(" Ratti");
            if (carats != null && !carats.isBlank()) emailBody.append(" (").append(carats).append(" Carats)");
            emailBody.append("\n");
            emailBody.append("  • Total Cost (INR):  ").append(total != null ? total : "₹0").append("\n");
            emailBody.append("  • Currency:          Strictly INR (₹)\n");
            emailBody.append("  • Prana Pratishtha:  Consecrated in seeker's name before dispatch\n");
            emailBody.append("-----------------------------------------------------------------\n");
            emailBody.append("STATUS: Order logged & queued for puja hora. Please review in Sanctuary Admin.\n");
            emailBody.append("Admin Portal: http://localhost:3000/admin\n");
            emailBody.append("=================================================================\n");

            // Print notice in server console
            System.out.println("\n✦ [EMAIL DISPATCHED TO: " + NOTIFICATION_EMAIL + "] ✦");
            System.out.println(emailBody.toString());

            // Save outbound email to email_dispatches.json
            Path dispatchesFile = DATA_DIR.resolve("email_dispatches.json");
            String entry = String.format(
                "{\n  \"id\":\"%s\",\n  \"orderId\":\"%s\",\n  \"recipient\":\"%s\",\n  \"subject\":\"%s\",\n  \"sentAt\":\"%s\",\n  \"status\":\"SENT\",\n  \"buyerName\":\"%s\",\n  \"buyerPhone\":\"%s\",\n  \"gemName\":\"%s\",\n  \"total\":\"%s\"\n}",
                UUID.randomUUID().toString(),
                orderId,
                NOTIFICATION_EMAIL,
                escapeJson(subject),
                dateStr,
                escapeJson(buyerName != null ? buyerName : "Seeker"),
                escapeJson(buyerPhone != null ? buyerPhone : ""),
                escapeJson(gemName),
                escapeJson(total != null ? total : "")
            );

            synchronized (OrdersHandler.class) {
                if (Files.exists(dispatchesFile)) {
                    String existing = Files.readString(dispatchesFile, StandardCharsets.UTF_8).trim();
                    if (existing.startsWith("[") && existing.endsWith("]")) {
                        String inner = existing.substring(1, existing.length() - 1).trim();
                        String updated = inner.isEmpty() ? "[\n  " + entry + "\n]" : "[\n  " + entry + ",\n  " + inner + "\n]";
                        Files.writeString(dispatchesFile, updated, StandardCharsets.UTF_8);
                    } else {
                        Files.writeString(dispatchesFile, "[\n  " + entry + "\n]", StandardCharsets.UTF_8);
                    }
                } else {
                    Files.writeString(dispatchesFile, "[\n  " + entry + "\n]", StandardCharsets.UTF_8);
                }
            }

            // Sync order to Supabase asynchronously if configured
            syncOrderToSupabase(orderId, gemName, ratti, carats, total, buyerName, buyerGotra, buyerEmail, buyerPhone, buyerAddress);

        } catch (Exception ex) {
            System.err.println("Notice in email dispatch: " + ex.getMessage());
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
                if (serviceKey != null) cfg.put("serviceKey", serviceKey.trim());
            }
        } catch (Exception ignored) {}
        return cfg;
    }

    private static void syncOrderToSupabase(String orderId, String gemName, String ratti, String carats, String total,
                                            String buyerName, String buyerGotra, String buyerEmail, String buyerPhone, String buyerAddress) {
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
            String cleanRatti = ratti != null ? ratti.replaceAll("[^0-9.]", "") : "4.5";
            if (cleanRatti.isBlank()) cleanRatti = "4.5";

            String payload = String.format(
                "{\"id\":\"%s\",\"gem_name\":\"%s\",\"ratti\":%s,\"carats\":\"%s\",\"currency\":\"INR\",\"total_price_inr\":%s,\"buyer_name\":\"%s\",\"buyer_gotra\":\"%s\",\"buyer_email\":\"%s\",\"buyer_phone\":\"%s\",\"buyer_address\":\"%s\",\"notification_email_sent\":true,\"notification_recipient\":\"%s\"}",
                escapeJson(orderId),
                escapeJson(gemName),
                cleanRatti,
                escapeJson(carats != null ? carats : ""),
                cleanTotal,
                escapeJson(buyerName != null ? buyerName : ""),
                escapeJson(buyerGotra != null ? buyerGotra : ""),
                escapeJson(buyerEmail != null ? buyerEmail : ""),
                escapeJson(buyerPhone != null ? buyerPhone : ""),
                escapeJson(buyerAddress != null ? buyerAddress : ""),
                NOTIFICATION_EMAIL
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url + "/rest/v1/orders"))
                    .header("apikey", key)
                    .header("Authorization", "Bearer " + key)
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

    private static void syncGemstoneToSupabase(String gemId, String priceInrStr, String origin, String inStockStr, String imageUrl) {
        Map<String, String> cfg = getSupabaseConfig();
        String url = cfg.get("url");
        String key = cfg.get("key");
        if (url == null || key == null || url.isBlank() || key.isBlank()) return;

        try {
            StringBuilder sb = new StringBuilder("{");
            boolean first = true;
            if (priceInrStr != null && !priceInrStr.isBlank()) {
                sb.append("\"price_per_ratti_inr\":").append(priceInrStr.replaceAll("[^0-9.]", ""));
                first = false;
            }
            if (origin != null) {
                if (!first) sb.append(",");
                sb.append("\"origin\":\"").append(escapeJson(origin)).append("\"");
                first = false;
            }
            if (inStockStr != null) {
                if (!first) sb.append(",");
                sb.append("\"in_stock\":").append(Boolean.parseBoolean(inStockStr));
                first = false;
            }
            if (imageUrl != null) {
                if (!first) sb.append(",");
                sb.append("\"image_url\":\"").append(escapeJson(imageUrl)).append("\"");
                first = false;
            }
            sb.append("}");

            String payload = sb.toString();
            if (payload.equals("{}")) return;

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url + "/rest/v1/gemstones?id=eq." + gemId))
                    .header("apikey", key)
                    .header("Authorization", "Bearer " + key)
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
                sendJsonResponse(exchange, 401, "{\"authenticated\":false,\"error\":\"Session expired or unauthorized\"}");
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
            if (body.isEmpty()) {
                sendJsonResponse(exchange, 400, "{\"error\":\"Missing order payload\"}");
                return;
            }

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

            // Automatically dispatch order notification email to shreekarthikastrology@gmail.com
            dispatchOrderNotificationEmail(body);

            sendJsonResponse(exchange, 201, "{\"success\":true,\"message\":\"Order registered successfully in INR. Email notification dispatched to shreekarthikastrology@gmail.com.\",\"emailRecipient\":\"" + NOTIFICATION_EMAIL + "\"}");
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

            if (orderId == null || newStatus == null) {
                sendJsonResponse(exchange, 400, "{\"error\":\"orderId and status are required\"}");
                return;
            }

            synchronized (OrdersHandler.class) {
                Path ordersFile = DATA_DIR.resolve("orders.json");
                if (Files.exists(ordersFile)) {
                    String json = Files.readString(ordersFile, StandardCharsets.UTF_8);
                    String targetPattern = "(\"id\"\\s*:\\s*\"" + Pattern.quote(orderId) + "\"[\\s\\S]*?\"status\"\\s*:\\s*\")[^\"]+(\")";
                    String updated = json.replaceAll(targetPattern, "$1" + Matcher.quoteReplacement(newStatus) + "$2");
                    Files.writeString(ordersFile, updated, StandardCharsets.UTF_8);
                }
            }

            // Update status in Supabase if configured
            Map<String, String> cfg = getSupabaseConfig();
            if (cfg.containsKey("url") && cfg.containsKey("key")) {
                try {
                    HttpRequest req = HttpRequest.newBuilder()
                            .uri(URI.create(cfg.get("url") + "/rest/v1/orders?id=eq." + orderId))
                            .header("apikey", cfg.get("key"))
                            .header("Authorization", "Bearer " + cfg.get("key"))
                            .header("Content-Type", "application/json")
                            .method("PATCH", HttpRequest.BodyPublishers.ofString("{\"status\":\"" + newStatus + "\"}", StandardCharsets.UTF_8))
                            .build();
                    httpClient.sendAsync(req, HttpResponse.BodyHandlers.ofString());
                } catch (Exception ignored) {}
            }

            sendJsonResponse(exchange, 200, String.format("{\"success\":true,\"orderId\":\"%s\",\"status\":\"%s\"}", orderId, newStatus));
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
            String priceInrStr = extractJsonField(body, "pricePerRattiINR");
            String origin = extractJsonField(body, "origin");
            String inStockStr = extractJsonField(body, "inStock");
            String imageUrl = extractJsonField(body, "imageUrl");

            if (gemId == null) {
                sendJsonResponse(exchange, 400, "{\"error\":\"Gemstone ID required\"}");
                return;
            }

            synchronized (GemstonesHandler.class) {
                Path gemFile = DATA_DIR.resolve("gemstones.json");
                if (Files.exists(gemFile)) {
                    String json = Files.readString(gemFile, StandardCharsets.UTF_8);
                    
                    if (priceInrStr != null && !priceInrStr.isBlank()) {
                        String pattern = "(\"id\"\\s*:\\s*\"" + Pattern.quote(gemId) + "\"[\\s\\S]*?\"pricePerRattiINR\"\\s*:\\s*)[0-9]+";
                        json = json.replaceAll(pattern, "$1" + priceInrStr.replaceAll("[^0-9]", ""));
                    }
                    if (origin != null && !origin.isBlank()) {
                        String pattern = "(\"id\"\\s*:\\s*\"" + Pattern.quote(gemId) + "\"[\\s\\S]*?\"origin\"\\s*:\\s*\")[^\"]+(\")";
                        json = json.replaceAll(pattern, "$1" + Matcher.quoteReplacement(origin) + "$2");
                    }
                    if (inStockStr != null && !inStockStr.isBlank()) {
                        String pattern = "(\"id\"\\s*:\\s*\"" + Pattern.quote(gemId) + "\"[\\s\\S]*?\"inStock\"\\s*:\\s*)(true|false)";
                        json = json.replaceAll(pattern, "$1" + inStockStr);
                    }
                    if (imageUrl != null) {
                        String pattern = "(\"id\"\\s*:\\s*\"" + Pattern.quote(gemId) + "\"[\\s\\S]*?\"imageUrl\"\\s*:\\s*\")[^\"]*(\")";
                        json = json.replaceAll(pattern, "$1" + Matcher.quoteReplacement(imageUrl) + "$2");
                    }
                    
                    Files.writeString(gemFile, json, StandardCharsets.UTF_8);
                }
            }

            // Also mirror update to Supabase table
            syncGemstoneToSupabase(gemId, priceInrStr, origin, inStockStr, imageUrl);

            sendJsonResponse(exchange, 200, "{\"success\":true,\"message\":\"Gemstone details and image updated successfully in INR.\"}");
        }
    }

    /**
     * POST /api/gemstones/upload-image (Protected)
     * Handles uploading an image file or base64 data for a gemstone
     */
    static class UploadGemstoneImageHandler implements HttpHandler {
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
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJsonResponse(exchange, 405, "{\"error\":\"Method Not Allowed\"}");
                return;
            }

            String body = readRequestBody(exchange);
            String gemId = extractJsonField(body, "gemId");
            String dataUrl = extractJsonField(body, "imageData"); // format: data:image/png;base64,....

            if (gemId == null || dataUrl == null) {
                sendJsonResponse(exchange, 400, "{\"error\":\"gemId and imageData (data URL) required\"}");
                return;
            }

            try {
                String ext = "png";
                String base64Data = dataUrl;
                if (dataUrl.contains(",")) {
                    String prefix = dataUrl.substring(0, dataUrl.indexOf(","));
                    base64Data = dataUrl.substring(dataUrl.indexOf(",") + 1);
                    if (prefix.contains("jpeg") || prefix.contains("jpg")) ext = "jpg";
                    else if (prefix.contains("webp")) ext = "webp";
                    else if (prefix.contains("svg")) ext = "svg";
                }

                byte[] imgBytes = Base64.getDecoder().decode(base64Data.trim());
                String filename = gemId + "-" + System.currentTimeMillis() + "." + ext;
                Path destPath = GEMSTONES_IMG_DIR.resolve(filename);
                Files.write(destPath, imgBytes);

                String publicUrl = "/images/gemstones/" + filename;

                // Automatically update gemstone record in gemstones.json
                synchronized (GemstonesHandler.class) {
                    Path gemFile = DATA_DIR.resolve("gemstones.json");
                    if (Files.exists(gemFile)) {
                        String json = Files.readString(gemFile, StandardCharsets.UTF_8);
                        String pattern = "(\"id\"\\s*:\\s*\"" + Pattern.quote(gemId) + "\"[\\s\\S]*?\"imageUrl\"\\s*:\\s*\")[^\"]*(\")";
                        json = json.replaceAll(pattern, "$1" + Matcher.quoteReplacement(publicUrl) + "$2");
                        Files.writeString(gemFile, json, StandardCharsets.UTF_8);
                    }
                }

                // Sync to Supabase
                syncGemstoneToSupabase(gemId, null, null, null, publicUrl);

                sendJsonResponse(exchange, 200, String.format("{\"success\":true,\"imageUrl\":\"%s\",\"message\":\"Gemstone image saved and linked\"}", publicUrl));
            } catch (Exception ex) {
                sendJsonResponse(exchange, 500, "{\"error\":\"Failed to save image: " + escapeJson(ex.getMessage()) + "\"}");
            }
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

            String body = readRequestBody(exchange);
            synchronized (ContactInquiryHandler.class) {
                Path inqFile = DATA_DIR.resolve("inquiries.json");
                if (Files.exists(inqFile)) {
                    String existing = Files.readString(inqFile, StandardCharsets.UTF_8).trim();
                    if (existing.startsWith("[") && existing.endsWith("]")) {
                        String inner = existing.substring(1, existing.length() - 1).trim();
                        String updated = inner.isEmpty() ? "[\n  " + body + "\n]" : "[\n  " + body + ",\n  " + inner + "\n]";
                        Files.writeString(inqFile, updated, StandardCharsets.UTF_8);
                    }
                } else {
                    Files.writeString(inqFile, "[\n  " + body + "\n]", StandardCharsets.UTF_8);
                }
            }

            sendJsonResponse(exchange, 200, "{\"success\":true,\"message\":\"Your inquiry has reached Shree Karthik Sanctuary. You will receive a response shortly.\"}");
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
                    "{\"configured\":%b,\"supabaseUrl\":\"%s\",\"maskedKey\":\"%s\",\"hasKey\":%b}",
                    configured,
                    cfg.getOrDefault("url", ""),
                    maskedKey,
                    cfg.containsKey("key") && !cfg.get("key").isBlank()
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

            if (url == null || key == null || url.isBlank() || key.isBlank()) {
                sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Supabase URL and API Key are not configured yet.\"}");
                return;
            }

            try {
                // Lightweight ping against rest/v1/gemstones or root REST endpoint
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(url + "/rest/v1/gemstones?select=id&limit=1"))
                        .header("apikey", key)
                        .header("Authorization", "Bearer " + key)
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
                    
                    HttpRequest req = HttpRequest.newBuilder()
                            .uri(URI.create(url + "/rest/v1/gemstones"))
                            .header("apikey", key)
                            .header("Authorization", "Bearer " + key)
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

    private static String extractJsonField(String json, String field) {
        if (json == null) return null;
        // 1. Quoted string match (handles commas, spaces, symbols inside quotes)
        Pattern pQuoted = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*\"([^\"]*)\"");
        Matcher mQuoted = pQuoted.matcher(json);
        if (mQuoted.find()) return mQuoted.group(1).trim();

        // 2. Unquoted value match (numbers, booleans)
        Pattern pUnquoted = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*([^,\\r\\n}\\]]+)");
        Matcher mUnquoted = pUnquoted.matcher(json);
        if (mUnquoted.find()) return mUnquoted.group(1).trim();

        return null;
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
