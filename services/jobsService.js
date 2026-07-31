// Supabase CRUD functions for the jobs table
import { supabase } from '../config/supabase.js';

export async function createJob(job, userId) {
  const { data, error } = await supabase
    .from("jobs")
    .insert([{ ...job, user_id: userId }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getJobs(userId) {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function getJobById(id, userId) {
  const { data, error } = await supabase.from('jobs').select('*').eq('id', id)
.eq('user_id', userId).single();
  if (error) throw error;
  return data;
}

export async function updateJob(id, updates, userId) {
  const { data, error } = await supabase
    .from('jobs')
    .update(updates)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteJob(id, userId) {
  const { error } = await supabase.from('jobs').delete().eq('id', id).eq('user_id', userId);
  if (error) throw error;
  return true;
}