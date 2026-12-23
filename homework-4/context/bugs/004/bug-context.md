# Bug 004: Export can write files outside the export folder

## Observed behavior
A client sends `POST /export` with the name `../outside.json`.
The API answers with status 200. A file named `outside.json` appears in the parent folder of the export folder.

## Expected behavior
The API accepts only plain file names and writes only inside the export folder.
A name that leaves the export folder gets status 400 and no file is written.

## Steps to reproduce
1. Run `PORT=3000 npm start`.
2. Send `POST /export` with the header `x-api-key` and the body `{"name": "../outside.json"}`.
3. Look for `outside.json` in the parent folder of the export folder.

## Impact
An authorized client can overwrite files elsewhere on the server.
