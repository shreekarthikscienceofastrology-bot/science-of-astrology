const { spawn } = require('child_process');
const path = require('path');

const root = __dirname;
const port = Number(process.env.PORT || process.argv[2] || '3000');

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Invalid PORT "${process.env.PORT}". Choose a port between 1 and 65535.`);
  process.exit(1);
}

const compile = spawn(
  'javac',
  ['-encoding', 'UTF-8', '-d', path.join(root, 'bin'), path.join(root, 'src', 'AstrologyServer.java')],
  { cwd: root, stdio: 'inherit' }
);

compile.on('error', (error) => {
  console.error(`Could not start the Java compiler: ${error.message}`);
  process.exitCode = 1;
});

compile.on('exit', (code, signal) => {
  if (code !== 0) {
    if (signal) console.error(`Java compilation stopped by ${signal}.`);
    process.exitCode = code || 1;
    return;
  }

  const server = spawn(
    'java',
    ['-cp', path.join(root, 'bin'), 'AstrologyServer', String(port)],
    { cwd: root, stdio: 'inherit' }
  );

  server.on('error', (error) => {
    console.error(`Could not start the Java web server: ${error.message}`);
    process.exitCode = 1;
  });

  server.on('exit', (serverCode, serverSignal) => {
    if (serverSignal) console.error(`Java web server stopped by ${serverSignal}.`);
    process.exitCode = serverCode || (serverSignal ? 1 : 0);
  });
});
