# Security

Voice Magazine binds to `127.0.0.1` only and relays a fixed allow-list of engine routes. The relay rejects non-loopback `Host` headers (DNS rebinding), cross-origin and cross-site requests, and never forwards `DELETE`/`PUT` or profile-editing routes.

If you find a way around these protections, please open a private security advisory on GitHub instead of a public issue.
