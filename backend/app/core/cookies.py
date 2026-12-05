"""Cookie names/flags in one place so every module sets them identically."""
SURVIVOR_COOKIE = "kelela_sid"  # opaque survivor token (only its hash is stored server-side)
STAFF_COOKIE = "kelela_staff"
PLATFORM_COOKIE = "kelela_platform"

# Required on state-changing survivor requests. A cross-site <form> cannot add a custom
# header, and a cross-site fetch would need a CORS preflight we do not allow (defence
# in depth on top of SameSite=Strict).
CLIENT_HEADER = "X-Kelela-Client"
