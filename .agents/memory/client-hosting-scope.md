---
name: Client hosting scope
description: Hosting ownership and public-document decisions for the UVMAR handover
---

Prepare UVMAR for the client's own shared hosting/cPanel server, not a Replit-only production runtime. The existing tech agency will determine server details. The user supplied `uvmar.in` as the final domain; the email service is not yet decided.

**Why:** The user said the client wants to host the entire website on his own server and that their existing tech agency will figure out the server details.

**How to apply:** Keep builds portable and make missing server/runtime/email setup explicit. Do not assume cPanel includes Node.js or claim live email delivery without a configured service.

Keep all five supplied Solar Parks PDFs intentionally public and downloadable.

**Why:** The user explicitly answered yes when asked whether the uploaded park PDFs should stay publicly downloadable.

**How to apply:** Do not classify these PDFs as confidential or remove them during asset/security cleanup. Original business source-file cleanup and history rewrites require approval of the exact files and impact.
