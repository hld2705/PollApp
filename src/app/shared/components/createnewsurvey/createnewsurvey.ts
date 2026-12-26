import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Questions } from './questions/questions';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { createSurveyForm, createQuestionForm } from '../../forms/forms';
import { pushToSupabase } from '../../services/survey.service';
import { AbstractControl } from '@angular/forms';

@Component({
  selector: 'app-createnewsurvey',
  imports: [RouterLink, Questions, FormsModule, ReactiveFormsModule],
  templateUrl: './createnewsurvey.html',
  styleUrl: './createnewsurvey.scss',
})
export class Createnewsurvey {

  submitted = false;
  showConfirmation = false;

  survey = createSurveyForm();

  question = createQuestionForm();

  categories: string[] = [
    'All Surveys',
    'Team Activities',
    'Health & Wellness',
    'Gaming & Entertainment',
    'Education & Learning',
    'Lifestyle & Preferences',
    'Technology & Innovation'
  ];

  /**
   * Pushes the values to the question form
   */
  addQuestion() {
    this.survey.controls.questions.push(createQuestionForm());
  }

  menuOpen = false;
  category = '';

  /**
   * sets the category and updates if the user chooses 'All Surveys' the value is set to 'none'
   */
  chooseCategory(category: string) {
    this.category = category === 'All Surveys' ? '' : category;
    this.survey.controls.category.setValue(this.category);
    this.menuOpen = false;
  }

  /**
   * Small function for the category menu
   */
  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  /**
   * Gets 'raw value' from survey forms, checks if the survey is valid, and pushes it to the next function that actually pushes the same values to supabase
   */
  async publishSurvey() {
    this.submitted = true;
    this.survey.markAllAsTouched();
    if (this.survey.invalid) {
      return;
    }
    try {
      const surveyData = this.survey.getRawValue();
      const category = surveyData.category || 'All Surveys';
      const cleanedData = {
        ...surveyData, category, questions: this.cleanedQuestionsData(surveyData.questions)
      };
      if (cleanedData.questions.length === 0) {
        return;
      }
      await pushToSupabase(cleanedData);
      this.showConfirmationMessage();

    } catch (error) {
      console.error('ERROR PUBLISHING SURVEY:', error);
    }
    
  }

  /**
   * Sets the showConfirmation variable to true, which triggers the confirmation message to be displayed
   */
  showConfirmationMessage() {
    this.showConfirmation = true;
    console.log('Function triggered: showConfirmationMessage', this.showConfirmation);
  }

  /**
   * Function that cleans the empty fields of questions and answers before uploading it on to supabase
   */
  cleanedQuestionsData(questions: any[]) {
    return questions
      .map(question => ({
        ...question,
        question: question.question.trim(),
        answers: question.answers
          .map((answer: string) => answer.trim())
          .filter((answer: string) => answer.length > 0)
      }))
      .filter(question =>
        question.question.length > 0 &&
        question.answers.length > 0
      );
  }

  /**
   * Clears the inputfields
   */
  deleteInput(input: AbstractControl) {
    input.setValue('');
  }
}