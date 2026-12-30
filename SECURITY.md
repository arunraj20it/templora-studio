# Security policy

The editor runs locally and the SDK is distributed through npm. Review [dependency findings](docs/security-audit.md) before exposing it to untrusted inputs. Use trusted HTTPS endpoints and synthetic examples. Saved connections use encrypted storage with a key held by the browser profile. Scripts running in the app can access unlocked credentials. See [storage and recovery](docs/advanced.md#settings-storage). Do not use shared devices or untrusted builds with real credentials.

Report suspected security problems privately through GitHub’s private vulnerability reporting control once enabled. If unavailable, request a private contact from a maintainer without disclosing sensitive details. Do not attach tokens, personal data, raw prompts or private email templates. Include the version, affected workflow and a minimal sanitized reproduction. Maintainers must designate a monitored private channel before public launch.

Rotate a compromised provider credential at the provider. Removing a connection locally cannot revoke the upstream key.
