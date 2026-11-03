-- ==============================================================================
-- TRACKRJOB - RESUME MANAGER DATABASE SCHEMA & STORAGE SETUP
-- ==============================================================================
-- Run this script in your Supabase SQL Editor:
-- Supabase Dashboard -> SQL Editor -> New Query -> Paste & Click "Run"
--
-- This script safely:
-- 1. Creates the 'resumes' table (if not exists)
-- 2. Enables Row Level Security (RLS) on 'resumes'
-- 3. Sets up RLS policies for authenticated users on 'resumes'
-- 4. Adds nullable 'resume_id' foreign key to 'applications' table
-- 5. Configures private 'resumes' storage bucket (5MB limit)
-- 6. Configures bulletproof Storage RLS policies for user-specific folders
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Create the 'resumes' table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resumes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 2. Create indexes for performance
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON public.resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_resumes_created_at ON public.resumes(created_at DESC);

-- ------------------------------------------------------------------------------
-- 3. Enable Row Level Security (RLS) on public.resumes
-- ------------------------------------------------------------------------------
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 4. RLS Policies for public.resumes table
-- ------------------------------------------------------------------------------
-- Clean up any existing policies
DROP POLICY IF EXISTS "Users can view their own resumes" ON public.resumes;
DROP POLICY IF EXISTS "Users can insert their own resumes" ON public.resumes;
DROP POLICY IF EXISTS "Users can update their own resumes" ON public.resumes;
DROP POLICY IF EXISTS "Users can delete their own resumes" ON public.resumes;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.resumes;
DROP POLICY IF EXISTS "Enable insert access for authenticated users" ON public.resumes;
DROP POLICY IF EXISTS "Enable update access for authenticated users" ON public.resumes;
DROP POLICY IF EXISTS "Enable delete access for authenticated users" ON public.resumes;

-- SELECT policy: Users can read only their own resumes
CREATE POLICY "Users can view their own resumes"
    ON public.resumes FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- INSERT policy: Users can insert rows only for themselves
CREATE POLICY "Users can insert their own resumes"
    ON public.resumes FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- UPDATE policy: Users can update only their own resumes
CREATE POLICY "Users can update their own resumes"
    ON public.resumes FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- DELETE policy: Users can delete only their own resumes
CREATE POLICY "Users can delete their own resumes"
    ON public.resumes FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 5. Add nullable resume_id to existing applications table
-- ------------------------------------------------------------------------------
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = 'applications' 
          AND column_name = 'resume_id'
    ) THEN
        ALTER TABLE public.applications 
        ADD COLUMN resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_applications_resume_id ON public.applications(resume_id);

-- ------------------------------------------------------------------------------
-- 6. Create / Configure Private Storage Bucket 'resumes'
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'resumes',
    'resumes',
    false, -- Strictly private bucket: access requires signed URLs or authenticated RLS
    5242880, -- 5 MB upload limit
    ARRAY[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/octet-stream'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/octet-stream'
    ];

-- ------------------------------------------------------------------------------
-- 7. Storage RLS Policies (User-Specific Folder Isolation)
-- Files are stored under: resumes/<user_id>/<timestamp>-<filename>
-- We use both split_part(name, '/', 1) and storage.foldername(name)[1]
-- for maximum compatibility across Supabase environments.
-- ------------------------------------------------------------------------------
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Clean up any prior policies on storage.objects for the resumes bucket
DROP POLICY IF EXISTS "Users can upload resumes to their own folder" ON storage.objects;
DROP POLICY IF EXISTS "Users can read their own resumes" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own resumes" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own resumes" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload resumes" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can read resumes" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update resumes" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete resumes" ON storage.objects;
DROP POLICY IF EXISTS "Give users access to insert their own folder" ON storage.objects;
DROP POLICY IF EXISTS "Give users access to read their own folder" ON storage.objects;

-- Storage INSERT: Authenticated users can upload only into their own user_id folder
CREATE POLICY "Users can upload resumes to their own folder"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'resumes' AND (
            auth.uid()::text = split_part(name, '/', 1)
            OR auth.uid()::text = (storage.foldername(name))[1]
        )
    );

-- Storage SELECT: Authenticated users can view / download / sign URLs for their own files
-- NOTE: Postgres requires this SELECT policy for INSERT ... RETURNING to succeed on upload!
CREATE POLICY "Users can read their own resumes"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'resumes' AND (
            auth.uid()::text = split_part(name, '/', 1)
            OR auth.uid()::text = (storage.foldername(name))[1]
        )
    );

-- Storage UPDATE: Authenticated users can update files in their own folder
CREATE POLICY "Users can update their own resumes"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'resumes' AND (
            auth.uid()::text = split_part(name, '/', 1)
            OR auth.uid()::text = (storage.foldername(name))[1]
        )
    )
    WITH CHECK (
        bucket_id = 'resumes' AND (
            auth.uid()::text = split_part(name, '/', 1)
            OR auth.uid()::text = (storage.foldername(name))[1]
        )
    );

-- Storage DELETE: Authenticated users can delete files in their own folder
CREATE POLICY "Users can delete their own resumes"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'resumes' AND (
            auth.uid()::text = split_part(name, '/', 1)
            OR auth.uid()::text = (storage.foldername(name))[1]
        )
    );
