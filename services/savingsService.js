// Supabase CRUD functions for the savings table (single-row goal tracker for the MVP)
import { supabase } from '../config/supabase.js';

export async function getSavings(userId) {
  const { data, error } = await supabase
    .from('savings')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createSavings(savings, userId) {
  const { data, error } = await supabase
    .from('savings')
    .insert([{ ...savings, user_id: userId }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateSavings(id, updates, userId) {
  const { data, error } = await supabase
    .from('savings')
    .update(updates)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
