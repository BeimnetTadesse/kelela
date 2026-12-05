"""Privacy-preserving logging (NFR-02, NFR-18).

uvicorn's access log prints the client IP address for every request. KELELA must not log raw
IP addresses, so the access logger is switched off. Application logs must never contain
request bodies, search text, names, phone numbers or tokens.
"""
import logging


def configure_logging() -> None:
    logging.getLogger("uvicorn.access").disabled = True
