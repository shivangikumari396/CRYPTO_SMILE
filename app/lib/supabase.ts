import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yiajnzztttaufrsoxbxq.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlpYWpuenp0dHRhdWZyc294YnhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY1NTgxODIsImV4cCI6MjA2MjEzNDE4Mn0.F9CiruEwJ6ZnP2UzDOVa2XH-46gVVsWNcU2Y2qAr5zY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey); 