# Security decision drills

Practice the seven decisions that underpin the capstone projects. Write one synchronous JavaScript function per role. Each accepts an object and returns a string. Keep the input unchanged. The drills use synthetic records and run offline, without packages, credentials, cloud accounts or vendor services.

Use Node.js 24 from the root of the repository or the extracted practice bundle.

~~~sh
node labs/security-lab/check.mjs cyber --show
node labs/security-lab/check.mjs cyber --mine
~~~

The first command prints the contract, sample and reasoning for every public case. The second scores the untouched starter at 0/12. Implement the matching function in `labs/security-lab/student.mjs` and repeat the second command. Explain the first difference between your result and the expectation, then create a fresh input that tests the same rule. The checker executes local code. Run only code you have reviewed.

| Role ID | Decision | Extra test to design |
| --- | --- | --- |
| cyber | Deliver or escalate an email receipt | At second 120, change only the scan verdict and explain the effect. |
| engineer | Gate a cloud release | Give two environments the same build number and identify the missing identifier in the contract. |
| senior | Limit a code review assistant | Check whether approval of a previous revision covers a new change. |
| backend | Handle transfer retries | Reverse two conflicting rows and check that the decision holds. |
| central | Prioritize reviews with a local model | Compare model unavailability with unknown authorization. |
| specialist | Recertify mainframe access | Change the target register and test the effect of revoked membership at the source. |
| stores | Refund two discounted items | Verify that both refunds sum to the original net payment. |

## Move from a drill to a project

Use the contract in the online IDE when you move to a capstone. The drills isolate a single decision. The projects process batches and define their own input shapes, precedence rules and outputs.

For example, the two-item drill gives the last unit of a 101-unit coupon to the second item, yielding refunds of 540 and 359. The Stores AppSec project uses the largest fractional remainder across all items. For prices of 600 and 400 the first item has the larger fractional share, so the project pays 539 and 360. Both preserve the same 899-unit total.

## Verify your work

Each role has 12 public cases. Derive the result from the contract. The repository tests check input mutation, a plausible regression for each role and several boundary amounts. The reference run verifies the supplied examples. Use `--mine` to score your own implementation.

~~~sh
node labs/security-lab/check.mjs all --mine
node labs/security-lab/check.mjs all --reference
node --test tests/security-drills.test.mjs
~~~

`--student` is an alias for `--mine`. Exit codes are 0 for success, 1 for a failed test and 2 for an invalid option. The browser drills and the command line share the contracts in `site/security/drills.mjs`.

Record your boundary input, prediction, mismatch, fix and retest result in the project report. These public exercises assess individual decisions. Continue to the online capstone for its separate submission and grade. Test live concurrency, service permissions and operational performance independently.
