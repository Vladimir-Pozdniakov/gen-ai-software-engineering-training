# Security and privacy rules

## Access

- Deny by default. Each route declares its role.
- Load a card through `load_owned_card()` for cardholder routes.
- Return `404` for another user's resource.
- Require SCA for create, unfreeze, limit increase and card details.
- Do not require SCA for freeze, close or limit decrease.
- Staff writes need a reason code from section 4.6 of the specification.
- A person never approves their own request.

## Logging

- Log only fields on the allow list.
- Never log request or response bodies.
- Never log PAN, CVV, access tokens, processor tokens, session tokens, SCA proofs, card nicknames or staff notes.
- Include `correlation_id` in each log entry.

## Input and output

- Validate each input with a strict Pydantic model. Forbid unknown fields.
- Use parameterized queries only.
- Verify the webhook signature on the raw body, before parsing.
- Compare signatures in constant time.
- Return no internal details in errors.
- Never tell a cardholder which fraud rule matched.

## Failure direction

- If a security dependency fails, deny the action.
- The only exception: freeze and close work when the rate limit store fails.
