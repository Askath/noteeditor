# Fix lint errors

1. Remove the unnecessary optional chain in the save flow and make the bootstrap error callback explicitly accept `unknown` and return no value.
2. Run `pnpm lint` and the unit tests. Run further checks if the changes require them.

The current lint run reports three errors in these two files. No lint configuration changes are planned unless verification reveals another issue.
