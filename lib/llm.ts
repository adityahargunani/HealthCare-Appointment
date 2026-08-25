import { GoogleGenerativeAI } from '@google/generative-ai'

export interface PreVisitAnalysisResult {
  urgencyLevel: 'LOW' | 'MEDIUM' | 'HIGH'
  chiefComplaint: string
  suggestedQuestions: string[]
  triageSummary: string
  isFallback: boolean
  rawResponse?: string
}

export interface PostVisitAnalysisResult {
  patientFriendlySummary: string
  followUpSteps: string
  medicationSchedule: Array<{
    medicationName: string
    dosage: string
    frequency: string
    durationDays: number
    instructions: string
    reminderTimes: string[]
  }>
  isFallback: boolean
  rawResponse?: string
}

/**
 * Intelligent Clinical Heuristic Fallback Engine
 * Used when LLM API is unavailable, offline, or rate-limited.
 */
function heuristicPreVisitAnalysis(
  symptoms: string,
  duration?: string,
  severity?: string,
  medicalHistory?: string
): PreVisitAnalysisResult {
  const text = `${symptoms} ${severity || ''} ${medicalHistory || ''}`.toLowerCase()

  // High urgency keywords
  const highKeywords = [
    'chest pain',
    'shortness of breath',
    'severe',
    'unconscious',
    'stroke',
    'bleeding heavily',
    'blurred vision sudden',
    'paralysis',
    'extreme pain',
    'seizure',
    'anaphylaxis',
    'cardiac',
  ]

  // Medium urgency keywords
  const mediumKeywords = [
    'fever',
    'vomiting',
    'migraine',
    'infection',
    'swelling',
    'persistent cough',
    'sprain',
    'rash spreading',
    'dizziness',
    'abdominal pain',
    'diarrhea',
  ]

  let urgency: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW'
  if (highKeywords.some((k) => text.includes(k))) {
    urgency = 'HIGH'
  } else if (mediumKeywords.some((k) => text.includes(k))) {
    urgency = 'MEDIUM'
  } else if (severity && (severity.includes('8') || severity.includes('9') || severity.includes('10') || severity.toLowerCase().includes('severe'))) {
    urgency = 'HIGH'
  } else if (severity && (severity.includes('5') || severity.includes('6') || severity.includes('7') || severity.toLowerCase().includes('moderate'))) {
    urgency = 'MEDIUM'
  }

  // Extract chief complaint (first sentence or up to 80 chars)
  const firstSentence = symptoms.split(/[.!?\n]/)[0].trim()
  const chiefComplaint = firstSentence.length > 0 ? firstSentence : 'Patient reported non-specific discomfort'

  // Generate tailored questions based on context
  const questions: string[] = []
  if (text.includes('pain') || text.includes('ache')) {
    questions.push('On a scale of 1-10, does the pain radiate or worsen with specific activities?')
  }
  if (text.includes('fever') || text.includes('chills') || text.includes('temperature')) {
    questions.push('Have you tracked the highest recorded temperature and taken any antipyretics?')
  }
  if (text.includes('cough') || text.includes('throat') || text.includes('breath')) {
    questions.push('Is the cough productive with phlegm, and is there any nocturnal breathlessness?')
  }
  if (text.includes('stomach') || text.includes('abdomen') || text.includes('nausea') || text.includes('vomit')) {
    questions.push('Are symptoms correlated with specific meals or accompanied by bowel irregularities?')
  }

  // Ensure 3 suggested questions
  if (questions.length < 1) {
    questions.push(`How long has the symptom "${chiefComplaint}" been progressing?`)
  }
  if (questions.length < 2) {
    questions.push('Have you tried any OTC medications or home remedies with noticeable relief?')
  }
  if (questions.length < 3) {
    questions.push('Are there any secondary symptoms like fatigue, appetite changes, or sleep disruptions?')
  }

  const durationNote = duration ? ` for ${duration}` : ''
  const triageSummary = `Patient presents with ${chiefComplaint.toLowerCase()}${durationNote}. Triaged as ${urgency} urgency by clinical heuristic analyzer.`

  return {
    urgencyLevel: urgency,
    chiefComplaint,
    suggestedQuestions: questions.slice(0, 3),
    triageSummary,
    isFallback: true,
  }
}

/**
 * Intelligent Fallback for Post-Visit Summary & Prescriptions
 */
function heuristicPostVisitAnalysis(
  clinicalNotes: string,
  diagnosis?: string,
  prescriptions?: Array<any>
): PostVisitAnalysisResult {
  const cleanDiag = diagnosis && diagnosis.trim().length > 0 ? diagnosis.trim() : 'Clinical Evaluation'
  
  // Format patient-friendly explanation
  const patientFriendlySummary = `During your consultation for ${cleanDiag}, your doctor assessed your condition and recorded the following clinical notes: "${clinicalNotes}". Please follow the prescribed medication schedule and rest adequately.`
  
  const followUpSteps = `1. Take prescribed medications at the indicated times with water.\n2. Hydrate well and monitor your symptoms daily.\n3. Return for a follow-up review in 7 days or sooner if symptoms worsen.`

  // Default or parsed medication schedule
  const medSchedule = (prescriptions || []).map((p) => {
    const freq = (p.frequency || '').toLowerCase()
    let reminderTimes = ['09:00', '21:00']
    if (freq.includes('once') || freq.includes('1 time') || freq.includes('daily')) {
      reminderTimes = ['09:00']
    } else if (freq.includes('thrice') || freq.includes('3 times')) {
      reminderTimes = ['08:00', '14:00', '20:00']
    } else if (freq.includes('four') || freq.includes('4 times')) {
      reminderTimes = ['08:00', '12:00', '16:00', '20:00']
    }

    return {
      medicationName: p.medicationName || p.name || 'Prescription Medicine',
      dosage: p.dosage || 'As directed',
      frequency: p.frequency || 'Twice daily after food',
      durationDays: Number(p.durationDays) || 5,
      instructions: p.instructions || 'Take after meals with plenty of water.',
      reminderTimes,
    }
  })

  return {
    patientFriendlySummary,
    followUpSteps,
    medicationSchedule: medSchedule,
    isFallback: true,
  }
}

/**
 * Main LLM Pre-Visit Summary Generator
 * Prompt: "Analyse these symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor. Symptoms: <symptoms>"
 */
export async function generatePreVisitSummary(
  symptoms: string,
  duration?: string,
  severity?: string,
  medicalHistory?: string
): Promise<PreVisitAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey || apiKey.trim() === '' || apiKey === 'YOUR_GEMINI_API_KEY') {
    return heuristicPreVisitAnalysis(symptoms, duration, severity, medicalHistory)
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

    const promptText = `
You are an expert medical triage AI assistant for a healthcare clinic.
Prompt requirement:
"Analyse these symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor. Symptoms: ${symptoms}"

Additional patient context:
- Duration: ${duration || 'Not specified'}
- Self-reported Severity: ${severity || 'Not specified'}
- Relevant Medical History: ${medicalHistory || 'None reported'}

Respond ONLY with valid JSON in this exact structure without markdown backticks:
{
  "urgencyLevel": "Low" | "Medium" | "High",
  "chiefComplaint": "string summarising primary issue",
  "suggestedQuestions": [
    "Question 1 for doctor",
    "Question 2 for doctor",
    "Question 3 for doctor"
  ],
  "triageSummary": "Brief clinical triage summary (2-3 sentences)"
}
`

    const response = await model.generateContent(promptText)
    const rawText = response.response.text()
    
    // Parse JSON safely
    const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(cleanJson)

    const urgencyNormalized = (parsed.urgencyLevel || 'MEDIUM').toUpperCase() as 'LOW' | 'MEDIUM' | 'HIGH'
    const validUrgency = ['LOW', 'MEDIUM', 'HIGH'].includes(urgencyNormalized) ? urgencyNormalized : 'MEDIUM'

    return {
      urgencyLevel: validUrgency,
      chiefComplaint: parsed.chiefComplaint || symptoms.slice(0, 100),
      suggestedQuestions: Array.isArray(parsed.suggestedQuestions) ? parsed.suggestedQuestions.slice(0, 3) : [],
      triageSummary: parsed.triageSummary || `Pre-visit assessment for ${parsed.chiefComplaint || 'reported symptoms'}.`,
      isFallback: false,
      rawResponse: rawText,
    }
  } catch (error) {
    console.warn('Gemini LLM Pre-Visit generation failed, using clinical heuristic fallback:', error)
    const fallback = heuristicPreVisitAnalysis(symptoms, duration, severity, medicalHistory)
    fallback.rawResponse = `Fallback triggered due to: ${(error as Error).message}`
    return fallback
  }
}

/**
 * Main LLM Post-Visit Summary Generator
 * Prompt: "Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps: <notes>"
 */
export async function generatePostVisitSummary(
  clinicalNotes: string,
  diagnosis?: string,
  prescriptions?: Array<{
    medicationName: string
    dosage: string
    frequency: string
    durationDays: number
    instructions?: string
  }>
): Promise<PostVisitAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey || apiKey.trim() === '' || apiKey === 'YOUR_GEMINI_API_KEY') {
    return heuristicPostVisitAnalysis(clinicalNotes, diagnosis, prescriptions)
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

    const promptText = `
You are an expert clinical communication AI for a healthcare practice.
Prompt requirement:
"Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps: ${clinicalNotes}"

Doctor's Diagnosis: ${diagnosis || 'General Consultation'}
Structured Prescriptions entered by doctor:
${JSON.stringify(prescriptions || [], null, 2)}

Respond ONLY with valid JSON in this exact structure without markdown backticks:
{
  "patientFriendlySummary": "Clear, reassuring, plain-English summary of what the doctor diagnosed and what the patient should understand about their health condition (2-3 paragraphs).",
  "followUpSteps": "Bullet points or numbered steps detailing recovery, diet/rest, when to call clinic, and follow-up appointment.",
  "medicationSchedule": [
    {
      "medicationName": "string",
      "dosage": "string",
      "frequency": "string",
      "durationDays": 7,
      "instructions": "string (e.g. after meals with water)",
      "reminderTimes": ["08:00", "20:00"]
    }
  ]
}
`

    const response = await model.generateContent(promptText)
    const rawText = response.response.text()
    
    // Parse JSON safely
    const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(cleanJson)

    return {
      patientFriendlySummary: parsed.patientFriendlySummary || 'Please review your consultation notes and prescription.',
      followUpSteps: parsed.followUpSteps || 'Rest and follow prescribed medications.',
      medicationSchedule: Array.isArray(parsed.medicationSchedule) && parsed.medicationSchedule.length > 0
        ? parsed.medicationSchedule
        : (prescriptions || []).map(p => ({
            medicationName: p.medicationName,
            dosage: p.dosage,
            frequency: p.frequency,
            durationDays: p.durationDays,
            instructions: p.instructions || 'Take as prescribed',
            reminderTimes: ['09:00', '21:00'],
          })),
      isFallback: false,
      rawResponse: rawText,
    }
  } catch (error) {
    console.warn('Gemini LLM Post-Visit generation failed, using clinical heuristic fallback:', error)
    const fallback = heuristicPostVisitAnalysis(clinicalNotes, diagnosis, prescriptions)
    fallback.rawResponse = `Fallback triggered due to: ${(error as Error).message}`
    return fallback
  }
}
