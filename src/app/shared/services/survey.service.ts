import { Survey } from "../interfaces/interfaces";
import { supabase } from "./supabase";
import { Question } from "../interfaces/interfaces";
import { Answer } from '../interfaces/interfaces';
import { FormArray, FormControl, AbstractControl } from '@angular/forms';

/**
 * Takes all the gathered data from angular forms, forwards id to pushQuestionsToSupabase and pushes all of the gathered data to supabase
 */
export async function pushToSupabase(surveyData: any) {
    console.log('COMPLETE SURVEY DATA:', surveyData);
    let { data: category } = await supabase
        .from('Categories')
        .select('id')
        .eq('name', surveyData.category).maybeSingle();
    const { data, error } = await supabase
        .from('Surveys')
        .insert([{
            description: surveyData.description,
            title: surveyData.survey_name,
            end_date: surveyData.end_date,
            category_id: category?.id ?? null,
            category_name: surveyData.category
        }])
        .select('id')
        .single();
    if (error) throw error;
    const surveyId = data.id;
    await pushQuestionsToSupabase(surveyData, surveyId);
}

/**
 * Takes id from the column questions, forwards it to answers and pushes it to supabase
 */

export async function pushQuestionsToSupabase(surveyData: any, surveyId: number) {

    for (const question of surveyData.questions) {
        console.log('QUESTION:', question.question);
        console.log('ANSWERS:', question.answers);
        const { data, error } = await supabase
            .from('Questions')
            .insert([{
                text: question.question,
                multiple_answers: question.multiple_answers,
                survey_id: surveyId
            }])
            .select('id');

        if (error) throw error;

        const questionId = data[0].id;

        for (const answer of question.answers) {
            const { error: answerError } = await supabase
                .from('Answers')
                .insert([{
                    question_id: questionId,
                    text: answer
                }]);

            if (answerError) throw answerError;
        }
    }
}


export async function readSurveySupabase(): Promise<Survey[]> {
    let { data: Surveys, error } = await supabase
        .from('Surveys')
        .select('*')
    if (error) throw error;
    return Surveys ?? []
}

export async function readQuestionSupabase(surveyId: number): Promise<Question[]> {
    const { data: Question, error } = await supabase
        .from('Questions')
        .select('*')
        .eq('survey_id', surveyId);

    if (error) throw error;
    return Question ?? [];
}
export async function readAnswerSupabase(questionId: number[]): Promise<Answer[]> {
    let { data: Answers, error } = await supabase
        .from('Answers')
        .select('*')
        .in('question_id', questionId)
    if (error) throw error;
    return Answers ?? []
}

export function atLeastOneCheckedValidator(control: AbstractControl) {
    const answers = control as FormArray<FormControl<boolean>>;
    return answers.controls.some(answer => answer.value)
        ? null
        : { requiredSelection: true };
}

export async function insertVotesSupabase(votes: { question_id: number; answer_id: number }[]) {
    const { error } = await supabase
        .from('Votes')
        .insert(votes);
    if (error) throw error;
}

export async function readVotesSupabase(questionIds: number[]) {
    const { data, error } = await supabase
        .from('Votes')
        .select('*')
        .in('question_id', questionIds);

    if (error) throw error;

    return data ?? [];
}