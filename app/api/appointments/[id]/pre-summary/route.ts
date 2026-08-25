import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'
import { generatePreVisitSummary } from '@/lib/llm'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const apt = await prisma.appointment.findUnique({
      where: { id },
      include: { preVisitSummary: true },
    })

    if (!apt) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })
    }

    const { symptoms, duration, severity, medicalHistory } = await req.json()
    const sympToAnalyze = symptoms || apt.preVisitSummary?.symptomsRaw || 'General medical inquiry'

    const llmSummary = await generatePreVisitSummary(
      sympToAnalyze,
      duration || apt.preVisitSummary?.duration || undefined,
      severity || apt.preVisitSummary?.severity || undefined,
      medicalHistory || apt.preVisitSummary?.medicalHistory || undefined
    )

    const updated = await prisma.preVisitSummary.upsert({
      where: { appointmentId: id },
      create: {
        appointmentId: id,
        symptomsRaw: sympToAnalyze,
        duration: duration || null,
        severity: severity || null,
        medicalHistory: medicalHistory || null,
        urgencyLevel: llmSummary.urgencyLevel,
        chiefComplaint: llmSummary.chiefComplaint,
        suggestedQuestions: JSON.stringify(llmSummary.suggestedQuestions),
        triageSummary: llmSummary.triageSummary,
        isFallback: llmSummary.isFallback,
        rawLLMResponse: llmSummary.rawResponse || null,
      },
      update: {
        urgencyLevel: llmSummary.urgencyLevel,
        chiefComplaint: llmSummary.chiefComplaint,
        suggestedQuestions: JSON.stringify(llmSummary.suggestedQuestions),
        triageSummary: llmSummary.triageSummary,
        isFallback: llmSummary.isFallback,
        rawLLMResponse: llmSummary.rawResponse || null,
      },
    })

    return NextResponse.json({ success: true, preVisitSummary: updated })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to generate pre-visit summary' },
      { status: 500 }
    )
  }
}
