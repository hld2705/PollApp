import { Component, inject, signal, HostListener } from '@angular/core';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Question, Answer, Survey, Vote } from '../../interfaces/interfaces';
import { readQuestionSupabase, readAnswerSupabase, readSurveySupabase, insertVotesSupabase, readVotesSupabase } from '../../services/survey.service';
import { FormArray, FormControl, ReactiveFormsModule } from '@angular/forms';
import { createVotingForm } from '../../forms/forms'
import { numberToLetter } from '../../pipes/numberToLetter'


@Component({
  selector: 'app-surveydetails',
  imports: [RouterLink, DatePipe, ReactiveFormsModule, numberToLetter],
  templateUrl: './surveydetails.html',
  styleUrl: './surveydetails.scss',
})
export class Surveydetails {
  private route = inject(ActivatedRoute);
  surveyId = Number(this.route.snapshot.paramMap.get('id'));
  private router = inject(Router);

  functionOpen = true;

  votingForms = signal<Record<number, FormArray<FormControl<boolean>>>>({});
  survey = signal<Survey | null>(null);
  questions = signal<Question[]>([]);
  answers = signal<Answer[]>([]);
  votes = signal<Vote[]>([]);

  async ngOnInit() {
    const surveys = await readSurveySupabase();
    const selectedSurvey = surveys.find(survey => survey.id === this.surveyId);

    if (!selectedSurvey) return;
    this.survey.set(selectedSurvey);

    const questions = await readQuestionSupabase(selectedSurvey.id);
    this.questions.set(questions);

    if (questions.length === 0) return;
    const questionId = questions.map(question => question.id);

    const answers = await readAnswerSupabase(questionId);
    this.answers.set(answers);

    this.createVotingForms(questions, answers);

    const votes = await readVotesSupabase(questionId);
    this.votes.set(votes);

  }

  /**
 * Creates a voting form for each question based on its answers.
 */
  createVotingForms(questions: Question[], answers: Answer[]) {
    const votingForms: Record<number, FormArray<FormControl<boolean>>> = {};
    for (const question of questions) {
      const questionAnswers = answers.filter(
        answer => answer.question_id === question.id
      );
      votingForms[question.id] = createVotingForm(questionAnswers.length);
    }
    this.votingForms.set(votingForms);
  }

  /**
   * Function that filter questionsId needed for the percentage calculation
   */
  answersForQuestion(questionId: number) {
    return this.answers().filter(
      answer => answer.question_id === questionId
    );
  }

  /**
    * Function that gets answers and questions from voting form, needed for survey results
    */
  filteringAnswersId(questionId: number) {
    const questionAnswers = this.answersForQuestion(questionId);
    const selectedAnswers = questionAnswers.filter((answer, index) => {
      return this.votingForms()[questionId].at(index).value;
    });
    const answerIds = selectedAnswers.map(answer => answer.id);
    return answerIds;
  }

  /**
   * Collects all of the votes 
   */
  async completeSurvey() {
    const votes: { question_id: number; answer_id: number }[] = [];
    for (const question of this.questions()) {
      const answerIds = this.filteringAnswersId(question.id);
      for (const answerId of answerIds) {
        votes.push({
          question_id: question.id,
          answer_id: answerId
        });
      }
    }
    if (votes.length === 0) return;
    try {
      await insertVotesSupabase(votes);
      await this.router.navigate(['/']);
    } catch (error) {
    }
  }

  /**
   * Resizer so that the 'close results' function resizes on full window
   */
  @HostListener('window:resize')
  onResize() {
    if (window.innerWidth > 768) {
      this.functionOpen = true;
    }
  }

  /**
   * Function that toggles the survey results when in responsive 
   */
  functionMenu() {
    this.functionOpen = !this.functionOpen;
  }

  /**
   * Percentage calculator for the survey results
   */
  answerPercentage(questionId: number, answerId: number) {
    const questionVotes = this.votes().filter(
      vote => vote.question_id === questionId
    );
    const answerVotes = questionVotes.filter(
      vote => vote.answer_id === answerId
    ).length;
    if (questionVotes.length === 0) return 0;
    return Number(((answerVotes / questionVotes.length) * 100).toFixed(0));
  }
}
