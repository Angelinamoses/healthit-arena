
export type Challenge = {
  id: number;
  slug: string;
  title: string;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
  points: number;
};

export const challenges: Challenge[] = [
  {
    id: 1,
    slug: "hospital-admissions",
    title: "Analyze Hospital Admissions",
    category: "SQL",
    difficulty: "Easy",
    description:
      "Write a query to identify the total number of hospital admissions.",
    points: 10,
  },
  {
    id: 2,
    slug: "patient-readmission",
    title: "Identify Patient Readmissions",
    category: "Healthcare Analytics",
    difficulty: "Medium",
    description:
      "Identify patients readmitted within 30 days of discharge.",
    points: 20,
  },
  {
    id: 3,
    slug: "fhir-patient-resource",
    title: "Create a FHIR Patient Resource",
    category: "HL7 / FHIR",
    difficulty: "Medium",
    description:
      "Construct a valid FHIR Patient resource using JSON.",
    points: 20,
  },
  {
    id: 4,
    slug: "clinical-data-cleaning",
    title: "Clean Clinical Dataset",
    category: "Python",
    difficulty: "Easy",
    description:
      "Handle missing values and duplicate records in a clinical dataset.",
    points: 10,
  },
  {
    id: 5,
    slug: "readmission-prediction",
    title: "Build a Readmission Prediction Model",
    category: "Clinical AI / ML",
    difficulty: "Hard",
    description:
      "Develop a machine learning model to predict hospital readmission.",
    points: 30,
  },
];
