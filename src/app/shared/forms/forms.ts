import { FormArray, FormControl, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { atLeastOneCheckedValidator } from '../services/survey.service'

/**
 * Form for validating questions
 */
export function createQuestionForm() {
  return new FormGroup({
    question: new FormControl('', {
      nonNullable: true,
      validators: [noWhiteSpaceValidator],
    }),
    multiple_answers: new FormControl(false, { nonNullable: true }),
    answers: new FormArray([
      createAnswerForm(),
      createAnswerForm(),
    ]),
  });
}

/**
 * Needed for the live survey results, this FormArray will count the inputfields marked as checked and forward the needed info
 */
export function createVotingForm(answerCount: number) {
  return new FormArray(
    Array.from(
      { length: answerCount },
      () => new FormControl(false, { nonNullable: true })
    ),
    {
      validators: [atLeastOneCheckedValidator]
    }
  );
}

/**
 * Form for validating answers
 */
export function createAnswerForm() {
  return new FormControl('', {
    nonNullable: true,
    validators: [noWhiteSpaceValidator],
  });
}

/**
 * Form for validating survey
 */
export function createSurveyForm() {
  return new FormGroup({
    survey_name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), noWhiteSpaceValidator, Validators.pattern(/.*\p{L}.*/u)],
    }),
    description: new FormControl('', { nonNullable: true }),
    category: new FormControl('', { nonNullable: true }),
    end_date: new FormControl('', { nonNullable: true }),
    questions: new FormArray([createQuestionForm()]),
  });
}

/**
 * Custom validator for whitespaces
 */
export function noWhiteSpaceValidator(control: AbstractControl) {
  return control.value?.trim().length > 0
    ? null
    : { whitespace: true };
}

