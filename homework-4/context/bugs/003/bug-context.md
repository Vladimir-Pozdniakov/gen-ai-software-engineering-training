# Bug 003: API key handling fails the security review

## Observed behavior
- A secret scan of the repository reports a credential in the code base.
- The same key works on every installation. An operator cannot change it without a code change.
- A timing test shows that the response time changes with the number of correct leading characters in a wrong key.

## Expected behavior
- The repository holds no credential.
- An operator sets the key in the environment.
- The key check takes the same time for each wrong key.
- A request with a wrong or missing key gets status 401.

## Steps to reproduce
1. Run a secret scan on the repository.
2. Read the report.
3. Send many requests with keys that share a different number of leading characters with the real key.
4. Compare the response times.

## Impact
Anyone with read access to the repository can call the API. An attacker can guess the key from timing.
