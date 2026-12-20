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

    const votes = await readVotesSupabase(questionId);
    this.votes.set(votes);


    // Ovaj blok premjestiti u funkciju ne drzati ovako razbacano u ngOnInit
    const votingForms: Record<number, FormArray<FormControl<boolean>>> = {};
    for (const question of questions) {
      const questionAnswers = answers.filter(
        answer => answer.question_id === question.id
      );
      votingForms[question.id] = createVotingForm(questionAnswers.length);
    }
    this.votingForms.set(votingForms);

    for (const question of questions) {
      this.filteringAnswersId(question.id);
    }

  }

  answersForQuestion(questionId: number) {
    return this.answers().filter(
      answer => answer.question_id === questionId
    );
  }

  filteringAnswersId(questionId: number) {
    const questionAnswers = this.answersForQuestion(questionId);
    const selectedAnswers = questionAnswers.filter((answer, index) => {
      return this.votingForms()[questionId].at(index).value;
    });
    const answerIds = selectedAnswers.map(answer => answer.id);
    return answerIds;
  }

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

  @HostListener('window:resize')
  onResize() {
    if (window.innerWidth > 768) {
      this.functionOpen = true;
    }
  }

  functionMenu() {
    this.functionOpen = !this.functionOpen;
  }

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
