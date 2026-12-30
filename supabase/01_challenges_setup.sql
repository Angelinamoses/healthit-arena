-- HealthIT Arena: initial challenges table setup
-- This script was used to create the public challenge catalog.
-- Review existing objects before rerunning in an environment where the table may already exist.

-- 1. Create the challenges table
CREATE TABLE public.challenges (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    difficulty TEXT NOT NULL
        CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    description TEXT NOT NULL,
    points INTEGER NOT NULL DEFAULT 10
        CHECK (points >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Row Level Security
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;

-- 3. Allow everyone to read challenges
CREATE POLICY "Anyone can view challenges"
ON public.challenges
FOR SELECT
TO anon, authenticated
USING (true);

-- 4. Insert the initial challenges
INSERT INTO public.challenges
    (slug, title, category, difficulty, description, points)
VALUES
(
    'hospital-admissions',
    'Analyze Hospital Admissions',
    'SQL',
    'Easy',
    'Write a query to identify the total number of hospital admissions.',
    10
),
(
    'patient-readmission',
    'Identify Patient Readmissions',
    'Healthcare Analytics',
    'Medium',
    'Identify patients readmitted within 30 days of discharge.',
    20
),
(
    'fhir-patient-resource',
    'Create a FHIR Patient Resource',
    'HL7 / FHIR',
    'Medium',
    'Construct a valid FHIR Patient resource using JSON.',
    20
),
(
    'clinical-data-cleaning',
    'Clean Clinical Dataset',
    'Python',
    'Easy',
    'Handle missing values and duplicate records in a clinical dataset.',
    10
),
(
    'readmission-prediction',
    'Build a Readmission Prediction Model',
    'Clinical AI / ML',
    'Hard',
    'Develop a machine learning model to predict hospital readmission.',
    30
);
