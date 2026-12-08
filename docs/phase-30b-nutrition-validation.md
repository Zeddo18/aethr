# Phase 30B — nutrition estimate input validation

The optional maintenance estimate remains restricted to complete adult profiles and the `maintain` goal. This phase adds defensive validation for strict calendar dates, age boundaries, invalid clock values, non-finite or non-positive measurements, and non-positive/non-finite calculation outputs.

No calorie-deficit or calorie-surplus target is generated. The estimate remains optional and is not a prescription or medical guidance. The change does not alter food logging, saved meals, or the user's recorded nutrition data.

Automated tests cover the eighteenth-birthday boundary, a day before adulthood, impossible/malformed/future dates, invalid numeric inputs and invalid output ranges. These are calculation-unit tests, not clinical validation of the equation or a recommendation to use calorie targets.
