// cPanel/Passenger startup file. Requires Node.js 24 and an application URL
// routed so the service receives /api/* paths unchanged.
import("./dist/index.mjs").catch(() => {
  process.stderr.write("UVMAR API failed to start. Check the private application logs and configuration.\n");
  process.exit(1);
});
