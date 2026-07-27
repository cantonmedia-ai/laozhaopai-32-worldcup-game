# Full Winner Name Display

## Goal

Show the participant's full registered name on the public prize result after a successful phone-number lookup.

## Scope

- Return and display the full `players.name` value without masking.
- Continue excluding email addresses and phone numbers from the public API response.
- Leave the staff redemption page and all redemption behavior unchanged.

## Verification

- Update the public-result unit test first and confirm it fails against the masked-name behavior.
- Implement the minimal mapping change.
- Run the complete test suite, lint the changed files, build the application, and verify the production lookup API and page after deployment.
