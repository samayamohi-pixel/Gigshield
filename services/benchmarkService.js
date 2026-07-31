// Supabase read function for the community_benchmark table
import { supabase } from '../config/supabase.js';

export async function getBenchmarkRate(gigType) {
  const { data, error } = await supabase
    .from('community_benchmark')
    .select('*')
    .eq('gig_type', gigType)
    .maybeSingle();
  if (error) throw error;
  return data;
}