import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { Survey } from '../../interfaces/interfaces';
import { readSurveySupabase } from '../../services/survey.service';
import { DatePipe } from '@angular/common';
import { Question } from '../../interfaces/interfaces';
import { Answer } from '../../interfaces/interfaces';
import { readQuestionSupabase } from '../../services/survey.service';
import { readAnswerSupabase } from '../../services/survey.service';

@Component({
  selector: 'app-surveydetails',
  imports: [RouterLink, DatePipe],
  templateUrl: './surveydetails.html',
  styleUrl: './surveydetails.scss',
})
export class Surveydetails {
  private route = inject(ActivatedRoute);
  surveyId = Number(this.route.snapshot.paramMap.get('id'));

  survey = signal<Survey | null>(null);
  questions = signal<Question[]>([]);
  answers = signal<Answer[]>([]);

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
  }

}
