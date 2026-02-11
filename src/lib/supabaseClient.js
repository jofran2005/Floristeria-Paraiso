import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('CRITICAL: Missing Supabase environment variables. Check .env in local or Build Settings in Netlify.')
    console.error('VITE_SUPABASE_URL:', supabaseUrl ? 'Set' : 'Missing')
    console.error('VITE_SUPABASE_ANON_KEY:', supabaseAnonKey ? 'Set' : 'Missing')
}

export const SUPABASE_PROJECT_URL = supabaseUrl
export const SUPABASE_ANON_KEY = supabaseAnonKey

// Create client only if keys exist to avoid immediate crash, or handle gracefully
export const supabase = (supabaseUrl && supabaseAnonKey)
    ? createClient(supabaseUrl, supabaseAnonKey)
    : {
        from: () => ({
            select: () => Promise.resolve({ data: null, error: { message: "Supabase client not initialized (missing keys)" } }),
            upload: () => Promise.resolve({ data: null, error: { message: "Supabase client not initialized" } }),
            getPublicUrl: () => ({ data: { publicUrl: "" } })
        }),
        storage: {
            from: () => ({
                upload: () => Promise.resolve({ data: null, error: { message: "Supabase client not initialized" } }),
                getPublicUrl: () => ({ data: { publicUrl: "" } })
            })
        }
    }