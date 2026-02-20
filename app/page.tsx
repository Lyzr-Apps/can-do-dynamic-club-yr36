'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  FiPhone,
  FiPhoneOff,
  FiMic,
  FiMicOff,
  FiClock,
  FiSearch,
  FiSettings,
  FiGrid,
  FiList,
  FiX,
  FiCopy,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiAlertCircle,
  FiSend,
  FiTag,
  FiUser,
  FiHash,
  FiMessageSquare,
  FiActivity,
  FiPlus,
  FiArrowLeft,
  FiLoader,
  FiBarChart2,
  FiTrendingUp,
  FiPhoneCall,
  FiPhoneIncoming,
  FiCheckCircle,
  FiXCircle,
  FiRefreshCw,
  FiSave,
  FiExternalLink,
  FiInfo,
  FiSliders,
  FiTrash2,
  FiChevronDown,
  FiChevronUp,
  FiVolume2,
  FiVolumeX
} from 'react-icons/fi'

// ====== CONSTANTS ======
const OUTBOUND_CALL_AGENT_ID = '6998c15c344803d1bba89426'
const CALL_CLASSIFIER_AGENT_ID = '6998c15cf1e095e49ae10241'
const TEAM_NOTIFIER_AGENT_ID = '6998c16b344803d1bba89428'

const THEME_VARS = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--accent': '210 40% 92%',
  '--accent-foreground': '222 47% 11%',
  '--destructive': '0 84% 60%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--border': '214 32% 91%',
  '--input': '214 32% 85%',
  '--ring': '222 47% 11%',
  '--sidebar-background': '210 40% 97%',
  '--sidebar-border': '214 32% 91%',
  '--chart-1': '12 76% 61%',
  '--chart-2': '173 58% 39%',
  '--chart-3': '197 37% 24%',
  '--chart-4': '43 74% 66%',
  '--chart-5': '27 87% 67%',
  '--radius': '0.875rem',
} as React.CSSProperties

// ====== INTERFACES ======
interface TranscriptEntry {
  role: 'user' | 'assistant'
  text: string
  timestamp: string
}

interface CallRecord {
  id: string
  leadName: string
  phone: string
  context: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  transcript: TranscriptEntry[]
  classification?: string
  summary?: string
  keyTakeaways?: string
  nextSteps?: string
  leadQualityScore?: string
  sentiment?: string
  duration?: string
  timestamp: string
  notified: boolean
  slackChannel?: string
}

interface AppSettings {
  webhookUrl: string
  slackChannel: string
  callScript: string
}

interface ClassifierResponse {
  classification?: string
  summary?: string
  key_takeaways?: string
  next_steps?: string
  lead_quality_score?: string
  sentiment?: string
}

interface NotifierResponse {
  slack_message_sent?: string
  channel?: string
  message_preview?: string
  delivery_status?: string
  timestamp?: string
}

type Screen = 'dashboard' | 'call-log' | 'call-detail' | 'settings'

// ====== SAMPLE DATA ======
function generateSampleCalls(): CallRecord[] {
  return [
    {
      id: 'sample-001',
      leadName: 'Sarah Mitchell',
      phone: '+1 (555) 234-5678',
      context: 'Follow up on enterprise demo request for CRM platform.',
      status: 'completed',
      transcript: [
        { role: 'assistant', text: 'Hi Sarah, this is Alex from TechCorp. I am calling about the CRM demo you requested last week. Is this a good time?', timestamp: '10:02:15' },
        { role: 'user', text: 'Yes, hi Alex! I have been looking forward to this call. We are definitely interested in upgrading our current system.', timestamp: '10:02:28' },
        { role: 'assistant', text: 'Great to hear! Can you tell me about your current pain points with your existing CRM?', timestamp: '10:02:35' },
        { role: 'user', text: 'Our main issue is the lack of automation. We spend too much time on manual data entry and follow-ups. We need something that integrates with our email and calendar.', timestamp: '10:02:52' },
        { role: 'assistant', text: 'That makes sense. Our platform offers full automation for those workflows. Would you like to schedule a live demo with your team this week?', timestamp: '10:03:10' },
        { role: 'user', text: 'Absolutely. Thursday afternoon works best for us. We will have about 5 team members joining.', timestamp: '10:03:22' },
      ],
      classification: 'interested',
      summary: 'Sarah Mitchell expressed strong interest in upgrading their CRM system. Main pain points are manual data entry and lack of automation. Agreed to schedule a live demo for Thursday afternoon with 5 team members.',
      keyTakeaways: 'Strong buying signals, clear pain points identified, team demo scheduled for Thursday',
      nextSteps: 'Schedule demo for Thursday PM, prepare enterprise pricing, send calendar invite to Sarah',
      leadQualityScore: '9/10',
      sentiment: 'Very Positive',
      duration: '4:32',
      timestamp: '2026-02-20T10:02:00Z',
      notified: true,
      slackChannel: '#sales-leads',
    },
    {
      id: 'sample-002',
      leadName: 'James Rodriguez',
      phone: '+1 (555) 876-5432',
      context: 'Cold outreach for new marketing automation suite.',
      status: 'completed',
      transcript: [
        { role: 'assistant', text: 'Hi James, this is Alex from TechCorp. I am reaching out about our new marketing automation platform. Do you have a moment?', timestamp: '11:15:02' },
        { role: 'user', text: 'Not really a great time. Can you call back next week?', timestamp: '11:15:15' },
        { role: 'assistant', text: 'Of course! What day and time works best for you?', timestamp: '11:15:20' },
        { role: 'user', text: 'Tuesday morning, around 9 AM would be fine.', timestamp: '11:15:28' },
      ],
      classification: 'callback',
      summary: 'James was not available for the call but requested a callback for Tuesday morning around 9 AM.',
      keyTakeaways: 'Not a rejection, timing was off. Callback requested.',
      nextSteps: 'Schedule callback for Tuesday 9 AM, prepare tailored pitch for marketing automation',
      leadQualityScore: '5/10',
      sentiment: 'Neutral',
      duration: '1:15',
      timestamp: '2026-02-20T11:15:00Z',
      notified: false,
    },
    {
      id: 'sample-003',
      leadName: 'Emily Chen',
      phone: '+1 (555) 345-6789',
      context: 'Follow up on whitepaper download about data analytics.',
      status: 'completed',
      transcript: [
        { role: 'assistant', text: 'Hi Emily, this is Alex from TechCorp. I noticed you downloaded our data analytics whitepaper. I wanted to see if you had any questions.', timestamp: '14:30:05' },
        { role: 'user', text: 'Hi Alex. Thanks for calling. We are actually already committed to another vendor for this year. We signed a contract last month.', timestamp: '14:30:18' },
        { role: 'assistant', text: 'I understand completely. Would it be okay if I reached out closer to your renewal period?', timestamp: '14:30:30' },
        { role: 'user', text: 'Sure, our contract is up in December. Feel free to reach out then.', timestamp: '14:30:38' },
      ],
      classification: 'not_interested',
      summary: 'Emily has recently committed to another vendor with a contract through December. Open to being contacted near renewal period.',
      keyTakeaways: 'Already under contract with competitor, renewal in December, open to future contact',
      nextSteps: 'Set reminder for November outreach, note competitor info, add to nurture campaign',
      leadQualityScore: '3/10',
      sentiment: 'Polite but Not Interested',
      duration: '2:08',
      timestamp: '2026-02-20T14:30:00Z',
      notified: true,
      slackChannel: '#sales-leads',
    },
    {
      id: 'sample-004',
      leadName: 'Michael Torres',
      phone: '+1 (555) 999-1234',
      context: 'Inbound inquiry about pricing for team plan.',
      status: 'pending',
      transcript: [],
      duration: undefined,
      timestamp: '2026-02-20T15:45:00Z',
      notified: false,
    },
    {
      id: 'sample-005',
      leadName: 'Lisa Park',
      phone: '+1 (555) 111-2222',
      context: 'Webinar attendee - interested in product walkthrough.',
      status: 'completed',
      transcript: [
        { role: 'assistant', text: 'Hi, this is a message for Lisa Park from TechCorp regarding the webinar you attended. Please call us back at your convenience.', timestamp: '09:05:03' },
      ],
      classification: 'voicemail',
      summary: 'Left voicemail for Lisa Park. She attended the recent product webinar and showed interest in a walkthrough.',
      keyTakeaways: 'Voicemail left, was a webinar attendee',
      nextSteps: 'Follow up with email, try calling again tomorrow afternoon',
      leadQualityScore: '6/10',
      sentiment: 'Unknown',
      duration: '0:35',
      timestamp: '2026-02-20T09:05:00Z',
      notified: false,
    },
  ]
}

// ====== HELPERS ======
function getStatusBadgeClasses(status: string): string {
  switch (status) {
    case 'pending': return 'bg-gray-100 text-gray-700 border-gray-200'
    case 'in_progress': return 'bg-blue-50 text-blue-700 border-blue-200 animate-pulse'
    case 'completed': return 'bg-green-50 text-green-700 border-green-200'
    case 'failed': return 'bg-red-50 text-red-700 border-red-200'
    default: return 'bg-gray-100 text-gray-700 border-gray-200'
  }
}

function getClassificationBadgeClasses(classification: string): string {
  switch (classification) {
    case 'interested': return 'bg-green-50 text-green-700 border-green-200'
    case 'not_interested': return 'bg-red-50 text-red-700 border-red-200'
    case 'callback': return 'bg-yellow-50 text-yellow-700 border-yellow-200'
    case 'voicemail': return 'bg-purple-50 text-purple-700 border-purple-200'
    case 'no_answer': return 'bg-gray-100 text-gray-600 border-gray-200'
    default: return 'bg-gray-100 text-gray-600 border-gray-200'
  }
}

function formatClassification(c: string): string {
  if (!c) return 'N/A'
  return c.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
}

function formatTimestamp(ts: string): string {
  if (!ts) return '--'
  try {
    const d = new Date(ts)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ts
  }
}

function formatTime(ts: string): string {
  if (!ts) return '--'
  try {
    const d = new Date(ts)
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ts
  }
}

// ====== MARKDOWN RENDERER ======
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ====== ERROR BOUNDARY ======
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ====== SIDEBAR COMPONENT ======
function Sidebar({
  activeScreen,
  onNavigate,
  activeAgentId,
}: {
  activeScreen: Screen
  onNavigate: (screen: Screen) => void
  activeAgentId: string | null
}) {
  const navItems: { id: Screen; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <FiGrid className="w-4 h-4" /> },
    { id: 'call-log', label: 'Call Log', icon: <FiList className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <FiSettings className="w-4 h-4" /> },
  ]

  const agents = [
    { id: OUTBOUND_CALL_AGENT_ID, name: 'Outbound Call Agent', purpose: 'Places voice calls' },
    { id: CALL_CLASSIFIER_AGENT_ID, name: 'Call Classifier', purpose: 'Classifies outcomes' },
    { id: TEAM_NOTIFIER_AGENT_ID, name: 'Team Notifier', purpose: 'Sends Slack alerts' },
  ]

  return (
    <div className="w-64 h-screen flex flex-col border-r border-border" style={{ background: 'hsl(210 40% 97%)' }}>
      <div className="p-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <FiPhoneCall className="w-4.5 h-4.5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold text-sm tracking-tight text-foreground">Outbound Call Hub</h1>
            <p className="text-xs text-muted-foreground">Voice + AI Pipeline</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${activeScreen === item.id ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-accent hover:text-foreground'}`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-3 border-t border-border">
        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Agents</p>
        <div className="space-y-1.5">
          {agents.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2 px-3 py-1.5 rounded-lg">
              <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ====== METRIC CARD ======
function MetricCard({ label, value, icon, accent }: { label: string; value: string | number; icon: React.ReactNode; accent?: string }) {
  return (
    <Card className="border border-border shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
            <p className="text-2xl font-semibold text-foreground mt-1 tracking-tight">{value}</p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent ?? 'bg-accent'}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ====== CALL MODAL (Initiate Call) ======
function CallModal({
  open,
  onClose,
  onStartCall,
}: {
  open: boolean
  onClose: () => void
  onStartCall: (leadName: string, phone: string, context: string) => void
}) {
  const [form, setForm] = useState({ leadName: '', phone: '', context: '' })

  const handleSubmit = () => {
    if (!form.leadName.trim() || !form.phone.trim()) return
    onStartCall(form.leadName.trim(), form.phone.trim(), form.context.trim())
    setForm({ leadName: '', phone: '', context: '' })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FiPhone className="w-4 h-4" />
            Initiate Outbound Call
          </DialogTitle>
          <DialogDescription>Enter the lead details and context for the call.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label htmlFor="lead-name">Lead Name *</Label>
            <Input
              id="lead-name"
              placeholder="e.g., John Smith"
              value={form.leadName}
              onChange={(e) => setForm(prev => ({ ...prev, leadName: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="phone">Phone Number *</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="e.g., +1 (555) 123-4567"
              value={form.phone}
              onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="context">Call Context</Label>
            <Textarea
              id="context"
              placeholder="Brief description of why you are calling this lead..."
              value={form.context}
              onChange={(e) => setForm(prev => ({ ...prev, context: e.target.value }))}
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!form.leadName.trim() || !form.phone.trim()}>
            <FiPhone className="w-4 h-4 mr-2" />
            Start Call
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ====== ACTIVE CALL PANEL ======
function ActiveCallPanel({
  call,
  transcript,
  isConnected,
  isMuted,
  callDuration,
  thinking,
  onEndCall,
  onToggleMute,
}: {
  call: CallRecord
  transcript: TranscriptEntry[]
  isConnected: boolean
  isMuted: boolean
  callDuration: number
  thinking: boolean
  onEndCall: () => void
  onToggleMute: () => void
}) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [transcript])

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  return (
    <Card className="border-2 border-blue-200 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <FiPhoneCall className="w-5 h-5 text-blue-600 animate-pulse" />
            </div>
            <div>
              <CardTitle className="text-base">{call.leadName}</CardTitle>
              <CardDescription className="text-xs">{call.phone}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-mono text-sm">
              <FiClock className="w-3 h-3 mr-1" />
              {formatDuration(callDuration)}
            </Badge>
            <Badge variant="outline" className={isConnected ? 'bg-green-50 text-green-700 border-green-200' : 'bg-yellow-50 text-yellow-700 border-yellow-200'}>
              {isConnected ? 'Connected' : 'Connecting...'}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div ref={scrollRef} className="h-52 overflow-y-auto rounded-xl bg-muted/50 p-4 space-y-3">
          {transcript.length === 0 && !thinking && (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              <FiActivity className="w-4 h-4 mr-2 animate-pulse" />
              Waiting for conversation to begin...
            </div>
          )}
          {transcript.map((entry, idx) => (
            <div key={idx} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm ${entry.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-foreground'}`}>
                <p className="text-[10px] font-medium opacity-60 mb-0.5">{entry.role === 'user' ? 'Lead' : 'Agent'}</p>
                <p className="leading-relaxed">{entry.text}</p>
              </div>
            </div>
          ))}
          {thinking && (
            <div className="flex justify-start">
              <div className="bg-card border border-border rounded-xl px-3.5 py-2.5 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center justify-center gap-4">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={isMuted ? 'destructive' : 'outline'}
                  size="lg"
                  className="rounded-full w-12 h-12 p-0"
                  onClick={onToggleMute}
                >
                  {isMuted ? <FiMicOff className="w-5 h-5" /> : <FiMic className="w-5 h-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{isMuted ? 'Unmute' : 'Mute'}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="destructive"
                  size="lg"
                  className="rounded-full w-14 h-14 p-0"
                  onClick={onEndCall}
                >
                  <FiPhoneOff className="w-6 h-6" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>End Call</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardContent>
    </Card>
  )
}

// ====== DASHBOARD SCREEN ======
function DashboardScreen({
  calls,
  onInitiateCall,
  onSelectCall,
  activeCall,
  activeCallTranscript,
  isVoiceConnected,
  isMuted,
  callDuration,
  thinking,
  onEndCall,
  onToggleMute,
}: {
  calls: CallRecord[]
  onInitiateCall: () => void
  onSelectCall: (id: string) => void
  activeCall: CallRecord | null
  activeCallTranscript: TranscriptEntry[]
  isVoiceConnected: boolean
  isMuted: boolean
  callDuration: number
  thinking: boolean
  onEndCall: () => void
  onToggleMute: () => void
}) {
  const totalCalls = calls.length
  const classifiedCalls = calls.filter(c => !!c.classification).length
  const pendingCalls = calls.filter(c => c.status === 'pending' || c.status === 'in_progress').length
  const interestedCalls = calls.filter(c => c.classification === 'interested').length
  const interestedRate = totalCalls > 0 ? Math.round((interestedCalls / totalCalls) * 100) : 0

  const recentCalls = useMemo(() => {
    return [...calls].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 8)
  }, [calls])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground tracking-tight">Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Overview of your call activity</p>
        </div>
        <Button onClick={onInitiateCall} className="shadow-sm">
          <FiPlus className="w-4 h-4 mr-2" />
          Initiate Call
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Total Calls" value={totalCalls} icon={<FiPhone className="w-5 h-5 text-foreground" />} accent="bg-accent" />
        <MetricCard label="Classified" value={classifiedCalls} icon={<FiTag className="w-5 h-5 text-green-600" />} accent="bg-green-50" />
        <MetricCard label="Pending" value={pendingCalls} icon={<FiClock className="w-5 h-5 text-yellow-600" />} accent="bg-yellow-50" />
        <MetricCard label="Interested Rate" value={`${interestedRate}%`} icon={<FiTrendingUp className="w-5 h-5 text-blue-600" />} accent="bg-blue-50" />
      </div>

      {activeCall && (
        <ActiveCallPanel
          call={activeCall}
          transcript={activeCallTranscript}
          isConnected={isVoiceConnected}
          isMuted={isMuted}
          callDuration={callDuration}
          thinking={thinking}
          onEndCall={onEndCall}
          onToggleMute={onToggleMute}
        />
      )}

      <Card className="border border-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Calls</CardTitle>
          <CardDescription className="text-xs">Your latest outbound call activity</CardDescription>
        </CardHeader>
        <CardContent>
          {recentCalls.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <FiPhone className="w-8 h-8 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-medium">No calls yet</p>
              <p className="text-xs mt-1">Click "Initiate Call" to get started</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Lead Name</TableHead>
                    <TableHead className="text-xs">Phone</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Classification</TableHead>
                    <TableHead className="text-xs">Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentCalls.map((call) => (
                    <TableRow
                      key={call.id}
                      className="cursor-pointer hover:bg-accent/50 transition-colors"
                      onClick={() => onSelectCall(call.id)}
                    >
                      <TableCell className="font-medium text-sm">{call.leadName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{call.phone}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${getStatusBadgeClasses(call.status)}`}>
                          {formatClassification(call.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {call.classification ? (
                          <Badge variant="outline" className={`text-xs ${getClassificationBadgeClasses(call.classification)}`}>
                            {formatClassification(call.classification)}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">--</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatTime(call.timestamp)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ====== CALL LOG SCREEN ======
function CallLogScreen({
  calls,
  onSelectCall,
  onBulkNotify,
  bulkNotifyLoading,
}: {
  calls: CallRecord[]
  onSelectCall: (id: string) => void
  onBulkNotify: (ids: string[]) => void
  bulkNotifyLoading: boolean
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  const filteredCalls = useMemo(() => {
    return calls.filter(c => {
      const matchesSearch = !searchQuery ||
        c.leadName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone.includes(searchQuery)
      const matchesClass = classFilter === 'all' || c.classification === classFilter
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter
      return matchesSearch && matchesClass && matchesStatus
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }, [calls, searchQuery, classFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredCalls.length / pageSize))
  const paginatedCalls = filteredCalls.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedCalls.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(paginatedCalls.map(c => c.id))
    }
  }

  useEffect(() => { setCurrentPage(1) }, [searchQuery, classFilter, statusFilter])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground tracking-tight">Call Log</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{filteredCalls.length} call{filteredCalls.length !== 1 ? 's' : ''} found</p>
        </div>
        {selectedIds.length > 0 && (
          <Button
            onClick={() => onBulkNotify(selectedIds)}
            disabled={bulkNotifyLoading}
            variant="outline"
            className="shadow-sm"
          >
            {bulkNotifyLoading ? (
              <FiLoader className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <FiSend className="w-4 h-4 mr-2" />
            )}
            Notify Team ({selectedIds.length})
          </Button>
        )}
      </div>

      <Card className="border border-border shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or phone..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Classification" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classifications</SelectItem>
                <SelectItem value="interested">Interested</SelectItem>
                <SelectItem value="not_interested">Not Interested</SelectItem>
                <SelectItem value="callback">Callback</SelectItem>
                <SelectItem value="voicemail">Voicemail</SelectItem>
                <SelectItem value="no_answer">No Answer</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-border shadow-sm">
        <CardContent className="p-0">
          {filteredCalls.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              <FiSearch className="w-8 h-8 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-medium">No calls match your filters</p>
              <p className="text-xs mt-1">Try adjusting your search or filter criteria</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={paginatedCalls.length > 0 && selectedIds.length === paginatedCalls.length}
                          onCheckedChange={toggleSelectAll}
                        />
                      </TableHead>
                      <TableHead className="text-xs">Lead Name</TableHead>
                      <TableHead className="text-xs">Phone</TableHead>
                      <TableHead className="text-xs">Duration</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs">Classification</TableHead>
                      <TableHead className="text-xs">Time</TableHead>
                      <TableHead className="text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedCalls.map((call) => (
                      <TableRow key={call.id} className="hover:bg-accent/50 transition-colors">
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.includes(call.id)}
                            onCheckedChange={() => toggleSelect(call.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium text-sm">{call.leadName}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{call.phone}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{call.duration ?? '--'}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-xs ${getStatusBadgeClasses(call.status)}`}>
                            {formatClassification(call.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {call.classification ? (
                            <Badge variant="outline" className={`text-xs ${getClassificationBadgeClasses(call.classification)}`}>
                              {formatClassification(call.classification)}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">--</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{formatTimestamp(call.timestamp)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => onSelectCall(call.id)}>
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Showing {((currentPage - 1) * pageSize) + 1}-{Math.min(currentPage * pageSize, filteredCalls.length)} of {filteredCalls.length}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <FiChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-xs text-muted-foreground">Page {currentPage} of {totalPages}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    <FiChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ====== CALL DETAIL SCREEN ======
function CallDetailScreen({
  call,
  onBack,
  onClassify,
  onNotify,
  classifyLoading,
  notifyLoading,
  classifyError,
  notifyError,
  notifySuccess,
  slackChannel,
  setSlackChannel,
}: {
  call: CallRecord
  onBack: () => void
  onClassify: (callId: string) => void
  onNotify: (callId: string, channel: string) => void
  classifyLoading: boolean
  notifyLoading: boolean
  classifyError: string | null
  notifyError: string | null
  notifySuccess: string | null
  slackChannel: string
  setSlackChannel: (v: string) => void
}) {
  const transcriptScrollRef = useRef<HTMLDivElement>(null)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="rounded-xl">
          <FiArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <h2 className="text-lg font-semibold text-foreground tracking-tight">Call Detail</h2>
      </div>

      <Card className="border border-border shadow-sm">
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center">
                <FiUser className="w-6 h-6 text-foreground" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{call.leadName}</h3>
                <p className="text-sm text-muted-foreground">{call.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {call.duration && (
                <Badge variant="outline" className="text-xs">
                  <FiClock className="w-3 h-3 mr-1" />
                  {call.duration}
                </Badge>
              )}
              <Badge variant="outline" className={`text-xs ${getStatusBadgeClasses(call.status)}`}>
                {formatClassification(call.status)}
              </Badge>
              {call.classification && (
                <Badge variant="outline" className={`text-xs ${getClassificationBadgeClasses(call.classification)}`}>
                  {formatClassification(call.classification)}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">{formatTimestamp(call.timestamp)}</span>
            </div>
          </div>
          {call.context && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground font-medium mb-0.5">Context</p>
              <p className="text-sm text-foreground">{call.context}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Transcript - left column */}
        <div className="lg:col-span-3">
          <Card className="border border-border shadow-sm h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FiMessageSquare className="w-4 h-4" />
                Transcript
              </CardTitle>
              <CardDescription className="text-xs">{Array.isArray(call.transcript) ? call.transcript.length : 0} messages</CardDescription>
            </CardHeader>
            <CardContent>
              <div ref={transcriptScrollRef} className="h-80 overflow-y-auto rounded-xl bg-muted/30 p-4 space-y-3">
                {!Array.isArray(call.transcript) || call.transcript.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                    <FiInfo className="w-4 h-4 mr-2" />
                    No transcript available for this call
                  </div>
                ) : (
                  call.transcript.map((entry, idx) => (
                    <div key={idx} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm ${entry.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-foreground'}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-semibold opacity-70">{entry.role === 'user' ? 'Lead' : 'Agent'}</span>
                          <span className="text-[10px] opacity-50">{entry.timestamp}</span>
                        </div>
                        <p className="leading-relaxed">{entry.text}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Classification & Actions - right column */}
        <div className="lg:col-span-2 space-y-4">
          {/* Classification Card */}
          <Card className="border border-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FiTag className="w-4 h-4" />
                Classification
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {call.classification ? (
                <>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className={`${getClassificationBadgeClasses(call.classification)} text-sm px-3 py-1`}>
                      {formatClassification(call.classification)}
                    </Badge>
                    {call.leadQualityScore && (
                      <span className="text-sm font-semibold text-foreground">Score: {call.leadQualityScore}</span>
                    )}
                  </div>
                  {call.sentiment && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Sentiment</p>
                      <p className="text-sm text-foreground">{call.sentiment}</p>
                    </div>
                  )}
                  {call.summary && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Summary</p>
                      <div className="text-sm text-foreground bg-muted/50 rounded-lg p-3">{renderMarkdown(call.summary)}</div>
                    </div>
                  )}
                  {call.keyTakeaways && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Key Takeaways</p>
                      <div className="text-sm text-foreground bg-muted/50 rounded-lg p-3">{renderMarkdown(call.keyTakeaways)}</div>
                    </div>
                  )}
                  {call.nextSteps && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Next Steps</p>
                      <div className="text-sm text-foreground bg-muted/50 rounded-lg p-3">{renderMarkdown(call.nextSteps)}</div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-6">
                  <FiTag className="w-6 h-6 mx-auto mb-2 text-muted-foreground opacity-40" />
                  <p className="text-sm text-muted-foreground">Not yet classified</p>
                  <p className="text-xs text-muted-foreground mt-1">Click below to classify this call with AI</p>
                </div>
              )}

              {classifyError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
                  <FiAlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-red-700">{classifyError}</p>
                </div>
              )}

              <Button
                onClick={() => onClassify(call.id)}
                disabled={classifyLoading || call.status !== 'completed' || !Array.isArray(call.transcript) || call.transcript.length === 0}
                className="w-full"
                variant={call.classification ? 'outline' : 'default'}
              >
                {classifyLoading ? (
                  <FiLoader className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <FiBarChart2 className="w-4 h-4 mr-2" />
                )}
                {call.classification ? 'Re-classify Call' : 'Classify Call'}
              </Button>
            </CardContent>
          </Card>

          {/* Notify Team Card */}
          <Card className="border border-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FiSend className="w-4 h-4" />
                Notify Team
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {call.notified && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-green-50 border border-green-200">
                  <FiCheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-green-700 font-medium">Team notified</p>
                    {call.slackChannel && <p className="text-xs text-green-600 mt-0.5">Sent to {call.slackChannel}</p>}
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="notify-channel" className="text-xs">Slack Channel</Label>
                <Input
                  id="notify-channel"
                  placeholder="#sales-leads"
                  value={slackChannel}
                  onChange={(e) => setSlackChannel(e.target.value)}
                  className="mt-1"
                />
              </div>

              {notifyError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
                  <FiAlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-red-700">{notifyError}</p>
                </div>
              )}

              {notifySuccess && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-green-50 border border-green-200">
                  <FiCheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-green-700">{notifySuccess}</p>
                </div>
              )}

              <Button
                onClick={() => onNotify(call.id, slackChannel)}
                disabled={notifyLoading || !call.classification || !slackChannel.trim()}
                className="w-full"
                variant="outline"
              >
                {notifyLoading ? (
                  <FiLoader className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <FiSend className="w-4 h-4 mr-2" />
                )}
                {call.notified ? 'Notify Again' : 'Send to Slack'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ====== SETTINGS SCREEN ======
function SettingsScreen({
  settings,
  onSave,
  saved,
}: {
  settings: AppSettings
  onSave: (settings: AppSettings) => void
  saved: boolean
}) {
  const [local, setLocal] = useState<AppSettings>(settings)
  const [copied, setCopied] = useState(false)
  const [testLoading, setTestLoading] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)

  useEffect(() => { setLocal(settings) }, [settings])

  const handleCopy = () => {
    navigator.clipboard.writeText(local.webhookUrl).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleTestSlack = async () => {
    if (!local.slackChannel.trim()) return
    setTestLoading(true)
    setTestResult(null)
    try {
      const msg = `Send a test message to channel ${local.slackChannel}: This is a test notification from Outbound Call Hub. If you see this, Slack integration is working correctly.`
      const result = await callAIAgent(msg, TEAM_NOTIFIER_AGENT_ID)
      if (result.success) {
        setTestResult('Test message sent successfully!')
      } else {
        setTestResult(`Failed: ${result.error ?? 'Unknown error'}`)
      }
    } catch (err) {
      setTestResult('Failed to send test message. Check your channel configuration.')
    }
    setTestLoading(false)
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold text-foreground tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Configure your outbound call hub</p>
      </div>

      <Card className="border border-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FiExternalLink className="w-4 h-4" />
            Webhook Configuration
          </CardTitle>
          <CardDescription className="text-xs">Endpoint URL for incoming call triggers</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-xs">Webhook URL</Label>
            <div className="flex items-center gap-2 mt-1">
              <Input
                value={local.webhookUrl}
                onChange={(e) => setLocal(prev => ({ ...prev, webhookUrl: e.target.value }))}
                className="font-mono text-xs"
                placeholder="https://your-domain.com/api/webhook"
              />
              <Button variant="outline" size="sm" onClick={handleCopy} className="flex-shrink-0">
                {copied ? <FiCheck className="w-4 h-4" /> : <FiCopy className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FiHash className="w-4 h-4" />
            Slack Configuration
          </CardTitle>
          <CardDescription className="text-xs">Configure the default Slack channel for team notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-xs">Default Channel</Label>
            <Input
              value={local.slackChannel}
              onChange={(e) => setLocal(prev => ({ ...prev, slackChannel: e.target.value }))}
              placeholder="#sales-leads"
              className="mt-1"
            />
          </div>
          {testResult && (
            <div className={`flex items-start gap-2 p-3 rounded-lg ${testResult.startsWith('Failed') ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'}`}>
              {testResult.startsWith('Failed') ? (
                <FiAlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              ) : (
                <FiCheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              )}
              <p className={`text-xs ${testResult.startsWith('Failed') ? 'text-red-700' : 'text-green-700'}`}>{testResult}</p>
            </div>
          )}
          <Button variant="outline" size="sm" onClick={handleTestSlack} disabled={testLoading || !local.slackChannel.trim()}>
            {testLoading ? <FiLoader className="w-4 h-4 mr-2 animate-spin" /> : <FiSend className="w-4 h-4 mr-2" />}
            Send Test Message
          </Button>
        </CardContent>
      </Card>

      <Card className="border border-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FiSliders className="w-4 h-4" />
            Call Script
          </CardTitle>
          <CardDescription className="text-xs">Guided conversation script and instructions for outbound calls</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={local.callScript}
            onChange={(e) => setLocal(prev => ({ ...prev, callScript: e.target.value }))}
            placeholder="Enter your guided call script here. Include greeting, key questions, objection handling, and closing statements..."
            rows={8}
            className="font-mono text-xs"
          />
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={() => onSave(local)} className="shadow-sm">
          <FiSave className="w-4 h-4 mr-2" />
          Save Settings
        </Button>
        {saved && (
          <span className="flex items-center gap-1.5 text-xs text-green-600">
            <FiCheckCircle className="w-3.5 h-3.5" />
            Settings saved
          </span>
        )}
      </div>
    </div>
  )
}

// ====== MAIN PAGE ======
export default function Page() {
  // Navigation
  const [activeScreen, setActiveScreen] = useState<Screen>('dashboard')
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null)

  // Data
  const [calls, setCalls] = useState<CallRecord[]>([])
  const [sampleDataEnabled, setSampleDataEnabled] = useState(false)
  const [settings, setSettings] = useState<AppSettings>({
    webhookUrl: 'https://api.yourdomain.com/webhooks/outbound-calls',
    slackChannel: '#sales-leads',
    callScript: '',
  })
  const [settingsSaved, setSettingsSaved] = useState(false)

  // Call modal
  const [callModalOpen, setCallModalOpen] = useState(false)

  // Active voice call state
  const [activeCall, setActiveCall] = useState<CallRecord | null>(null)
  const [activeCallTranscript, setActiveCallTranscript] = useState<TranscriptEntry[]>([])
  const [isVoiceConnected, setIsVoiceConnected] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [thinking, setThinking] = useState(false)

  // Voice refs
  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const nextPlayTimeRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const isMutedRef = useRef(false)
  const sampleRateRef = useRef(24000)

  // Agent status
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Classification & Notify state
  const [classifyLoading, setClassifyLoading] = useState(false)
  const [classifyError, setClassifyError] = useState<string | null>(null)
  const [notifyLoading, setNotifyLoading] = useState(false)
  const [notifyError, setNotifyError] = useState<string | null>(null)
  const [notifySuccess, setNotifySuccess] = useState<string | null>(null)
  const [bulkNotifyLoading, setBulkNotifyLoading] = useState(false)

  // Slack channel for detail screen
  const [detailSlackChannel, setDetailSlackChannel] = useState('')

  // Load settings from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('outbound-call-hub-settings')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed && typeof parsed === 'object') {
          setSettings(prev => ({ ...prev, ...parsed }))
        }
      }
    } catch {}
  }, [])

  // Set default slack channel from settings
  useEffect(() => {
    if (settings.slackChannel) {
      setDetailSlackChannel(settings.slackChannel)
    }
  }, [settings.slackChannel])

  // Toggle sample data
  useEffect(() => {
    if (sampleDataEnabled) {
      setCalls(generateSampleCalls())
    } else {
      setCalls([])
    }
  }, [sampleDataEnabled])

  // Sync muted ref
  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupVoice()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cleanup voice resources
  const cleanupVoice = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close()
      }
      wsRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    nextPlayTimeRef.current = 0
    setIsVoiceConnected(false)
    setThinking(false)
  }, [])

  // Start voice call
  const startVoiceCall = useCallback(async (call: CallRecord) => {
    setActiveCall(call)
    setActiveCallTranscript([])
    setCallDuration(0)
    setIsMuted(false)
    isMutedRef.current = false
    setActiveAgentId(OUTBOUND_CALL_AGENT_ID)

    try {
      // 1. Start session
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: OUTBOUND_CALL_AGENT_ID }),
      })
      const data = await res.json()

      if (!data.wsUrl) {
        throw new Error('No WebSocket URL received from voice server')
      }

      const sampleRate = data.audioConfig?.sampleRate ?? 24000
      sampleRateRef.current = sampleRate

      // 2. Setup AudioContext
      const audioContext = new AudioContext({ sampleRate })
      audioContextRef.current = audioContext

      // Playback gain node
      const gainNode = audioContext.createGain()
      gainNode.gain.value = 1
      gainNode.connect(audioContext.destination)

      nextPlayTimeRef.current = 0

      // 3. Connect WebSocket
      const ws = new WebSocket(data.wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setIsVoiceConnected(true)
        // Start call duration timer
        timerRef.current = setInterval(() => {
          setCallDuration(prev => prev + 1)
        }, 1000)
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio) {
            // Decode base64 PCM16 audio and schedule playback
            const audioData = atob(msg.audio)
            const arrayBuffer = new ArrayBuffer(audioData.length)
            const view = new Uint8Array(arrayBuffer)
            for (let i = 0; i < audioData.length; i++) {
              view[i] = audioData.charCodeAt(i)
            }
            const pcm16 = new Int16Array(arrayBuffer)
            const float32 = new Float32Array(pcm16.length)
            for (let i = 0; i < pcm16.length; i++) {
              float32[i] = pcm16[i] / 32768
            }

            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
              const buffer = audioContextRef.current.createBuffer(1, float32.length, sampleRate)
              buffer.getChannelData(0).set(float32)
              const source = audioContextRef.current.createBufferSource()
              source.buffer = buffer
              source.connect(gainNode)

              const now = audioContextRef.current.currentTime
              if (nextPlayTimeRef.current < now) nextPlayTimeRef.current = now
              source.start(nextPlayTimeRef.current)
              nextPlayTimeRef.current += buffer.duration
            }
          }

          if (msg.type === 'transcript') {
            const entry: TranscriptEntry = {
              role: msg.role === 'user' ? 'user' : 'assistant',
              text: msg.text ?? '',
              timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            }
            setActiveCallTranscript(prev => [...prev, entry])
            setThinking(false)
          }

          if (msg.type === 'thinking') {
            setThinking(true)
          }

          if (msg.type === 'clear') {
            setThinking(false)
          }

          if (msg.type === 'error') {
            console.error('Voice error:', msg.message)
          }
        } catch {}
      }

      ws.onclose = () => {
        setIsVoiceConnected(false)
        setActiveAgentId(null)
      }

      ws.onerror = () => {
        setIsVoiceConnected(false)
      }

      // 4. Microphone capture
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const micSource = audioContext.createMediaStreamSource(stream)
      const processor = audioContext.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      // Connect through a SILENT gain node to avoid echo
      const silentGain = audioContext.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioContext.destination)

      micSource.connect(processor)
      processor.connect(silentGain)

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return
        const float32Data = e.inputBuffer.getChannelData(0)
        const pcm16Data = new Int16Array(float32Data.length)
        for (let i = 0; i < float32Data.length; i++) {
          pcm16Data[i] = Math.max(-32768, Math.min(32767, Math.round(float32Data[i] * 32768)))
        }
        const bytes = new Uint8Array(pcm16Data.buffer)
        let binary = ''
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i])
        }
        const base64 = btoa(binary)

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({
            type: 'audio',
            audio: base64,
            sampleRate: sampleRate,
          }))
        }
      }

      // Update call status
      setCalls(prev => prev.map(c => c.id === call.id ? { ...c, status: 'in_progress' as const } : c))

    } catch (err) {
      console.error('Failed to start voice call:', err)
      setActiveCall(null)
      setActiveAgentId(null)
      cleanupVoice()
      // Mark call as failed
      setCalls(prev => prev.map(c => c.id === call.id ? { ...c, status: 'failed' as const } : c))
    }
  }, [cleanupVoice])

  // End voice call
  const endVoiceCall = useCallback(() => {
    if (!activeCall) return

    const finalTranscript = [...activeCallTranscript]
    const dur = callDuration
    const durStr = `${Math.floor(dur / 60)}:${(dur % 60).toString().padStart(2, '0')}`

    setCalls(prev => prev.map(c =>
      c.id === activeCall.id
        ? { ...c, status: 'completed' as const, transcript: finalTranscript, duration: durStr }
        : c
    ))

    cleanupVoice()
    setActiveCall(null)
    setActiveCallTranscript([])
    setCallDuration(0)
    setActiveAgentId(null)
  }, [activeCall, activeCallTranscript, callDuration, cleanupVoice])

  // Initiate new call
  const handleInitiateCall = useCallback((leadName: string, phone: string, context: string) => {
    const newCall: CallRecord = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      leadName,
      phone,
      context,
      status: 'pending',
      transcript: [],
      timestamp: new Date().toISOString(),
      notified: false,
    }
    setCalls(prev => [newCall, ...prev])
    setCallModalOpen(false)
    startVoiceCall(newCall)
  }, [startVoiceCall])

  // Navigate to call detail
  const handleSelectCall = useCallback((id: string) => {
    setSelectedCallId(id)
    setActiveScreen('call-detail')
    setClassifyError(null)
    setNotifyError(null)
    setNotifySuccess(null)
  }, [])

  // Classify call
  const handleClassifyCall = useCallback(async (callId: string) => {
    const call = calls.find(c => c.id === callId)
    if (!call || !Array.isArray(call.transcript) || call.transcript.length === 0) return

    setClassifyLoading(true)
    setClassifyError(null)
    setActiveAgentId(CALL_CLASSIFIER_AGENT_ID)

    try {
      const transcriptText = call.transcript.map(t => `${t.role === 'user' ? 'Lead' : 'Agent'}: ${t.text}`).join('\n')
      const message = `Please classify the following outbound sales call transcript and provide classification, summary, key takeaways, next steps, lead quality score, and sentiment:\n\nLead: ${call.leadName}\nPhone: ${call.phone}\nContext: ${call.context}\n\nTranscript:\n${transcriptText}`

      const result = await callAIAgent(message, CALL_CLASSIFIER_AGENT_ID)

      if (result.success) {
        const parsed = result?.response?.result as ClassifierResponse | undefined
        setCalls(prev => prev.map(c =>
          c.id === callId
            ? {
                ...c,
                classification: parsed?.classification ?? c.classification,
                summary: parsed?.summary ?? c.summary,
                keyTakeaways: parsed?.key_takeaways ?? c.keyTakeaways,
                nextSteps: parsed?.next_steps ?? c.nextSteps,
                leadQualityScore: parsed?.lead_quality_score ?? c.leadQualityScore,
                sentiment: parsed?.sentiment ?? c.sentiment,
              }
            : c
        ))
      } else {
        setClassifyError(result.error ?? 'Failed to classify call')
      }
    } catch (err) {
      setClassifyError('An unexpected error occurred during classification')
    }

    setClassifyLoading(false)
    setActiveAgentId(null)
  }, [calls])

  // Notify team
  const handleNotifyTeam = useCallback(async (callId: string, channel: string) => {
    const call = calls.find(c => c.id === callId)
    if (!call || !channel.trim()) return

    setNotifyLoading(true)
    setNotifyError(null)
    setNotifySuccess(null)
    setActiveAgentId(TEAM_NOTIFIER_AGENT_ID)

    try {
      const message = `Send a Slack message to channel ${channel} with the following call details:\nLead: ${call.leadName} (${call.phone})\nClassification: ${call.classification ?? 'Unclassified'}\nSummary: ${call.summary ?? 'No summary available'}\nKey Takeaways: ${call.keyTakeaways ?? 'None'}\nNext Steps: ${call.nextSteps ?? 'None'}\nLead Quality Score: ${call.leadQualityScore ?? 'N/A'}\nSentiment: ${call.sentiment ?? 'Unknown'}`

      const result = await callAIAgent(message, TEAM_NOTIFIER_AGENT_ID)

      if (result.success) {
        const parsed = result?.response?.result as NotifierResponse | undefined
        setCalls(prev => prev.map(c =>
          c.id === callId ? { ...c, notified: true, slackChannel: channel } : c
        ))
        const status = parsed?.delivery_status ?? 'sent'
        const preview = parsed?.message_preview ?? ''
        setNotifySuccess(`Message ${status} to ${parsed?.channel ?? channel}${preview ? ': ' + preview.slice(0, 100) : ''}`)
      } else {
        setNotifyError(result.error ?? 'Failed to send notification')
      }
    } catch (err) {
      setNotifyError('An unexpected error occurred while sending notification')
    }

    setNotifyLoading(false)
    setActiveAgentId(null)
  }, [calls])

  // Bulk notify
  const handleBulkNotify = useCallback(async (ids: string[]) => {
    if (!settings.slackChannel.trim()) return
    setBulkNotifyLoading(true)
    setActiveAgentId(TEAM_NOTIFIER_AGENT_ID)

    for (const id of ids) {
      const call = calls.find(c => c.id === id)
      if (call && call.classification) {
        try {
          const message = `Send a Slack message to channel ${settings.slackChannel} with the following call details:\nLead: ${call.leadName} (${call.phone})\nClassification: ${call.classification}\nSummary: ${call.summary ?? 'No summary available'}\nKey Takeaways: ${call.keyTakeaways ?? 'None'}\nNext Steps: ${call.nextSteps ?? 'None'}`

          const result = await callAIAgent(message, TEAM_NOTIFIER_AGENT_ID)
          if (result.success) {
            setCalls(prev => prev.map(c =>
              c.id === id ? { ...c, notified: true, slackChannel: settings.slackChannel } : c
            ))
          }
        } catch {}
      }
    }

    setBulkNotifyLoading(false)
    setActiveAgentId(null)
  }, [calls, settings.slackChannel])

  // Save settings
  const handleSaveSettings = useCallback((newSettings: AppSettings) => {
    setSettings(newSettings)
    setSettingsSaved(true)
    try {
      localStorage.setItem('outbound-call-hub-settings', JSON.stringify(newSettings))
    } catch {}
    setTimeout(() => setSettingsSaved(false), 3000)
  }, [])

  // Find selected call
  const selectedCall = useMemo(() => {
    if (!selectedCallId) return null
    return calls.find(c => c.id === selectedCallId) ?? null
  }, [calls, selectedCallId])

  // Navigate
  const handleNavigate = useCallback((screen: Screen) => {
    setActiveScreen(screen)
    if (screen !== 'call-detail') {
      setSelectedCallId(null)
      setClassifyError(null)
      setNotifyError(null)
      setNotifySuccess(null)
    }
  }, [])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans" >
        <div className="flex h-screen overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(210 20% 97%) 0%, hsl(220 25% 95%) 35%, hsl(200 20% 96%) 70%, hsl(230 15% 97%) 100%)' }}>
          {/* Sidebar */}
          <Sidebar activeScreen={activeScreen === 'call-detail' ? 'call-log' : activeScreen} onNavigate={handleNavigate} activeAgentId={activeAgentId} />

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto p-6">
              {/* Top bar with sample data toggle */}
              <div className="flex items-center justify-end mb-6">
                <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-card border border-border shadow-sm">
                  <Label htmlFor="sample-data" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                  <Switch
                    id="sample-data"
                    checked={sampleDataEnabled}
                    onCheckedChange={setSampleDataEnabled}
                  />
                </div>
              </div>

              {/* Screens */}
              {activeScreen === 'dashboard' && (
                <DashboardScreen
                  calls={calls}
                  onInitiateCall={() => setCallModalOpen(true)}
                  onSelectCall={handleSelectCall}
                  activeCall={activeCall}
                  activeCallTranscript={activeCallTranscript}
                  isVoiceConnected={isVoiceConnected}
                  isMuted={isMuted}
                  callDuration={callDuration}
                  thinking={thinking}
                  onEndCall={endVoiceCall}
                  onToggleMute={() => setIsMuted(p => !p)}
                />
              )}

              {activeScreen === 'call-log' && (
                <CallLogScreen
                  calls={calls}
                  onSelectCall={handleSelectCall}
                  onBulkNotify={handleBulkNotify}
                  bulkNotifyLoading={bulkNotifyLoading}
                />
              )}

              {activeScreen === 'call-detail' && selectedCall && (
                <CallDetailScreen
                  call={selectedCall}
                  onBack={() => handleNavigate('call-log')}
                  onClassify={handleClassifyCall}
                  onNotify={handleNotifyTeam}
                  classifyLoading={classifyLoading}
                  notifyLoading={notifyLoading}
                  classifyError={classifyError}
                  notifyError={notifyError}
                  notifySuccess={notifySuccess}
                  slackChannel={detailSlackChannel}
                  setSlackChannel={setDetailSlackChannel}
                />
              )}

              {activeScreen === 'call-detail' && !selectedCall && (
                <div className="text-center py-20 text-muted-foreground">
                  <FiAlertCircle className="w-8 h-8 mx-auto mb-3 opacity-40" />
                  <p className="text-sm font-medium">Call not found</p>
                  <Button variant="outline" size="sm" className="mt-4" onClick={() => handleNavigate('call-log')}>
                    <FiArrowLeft className="w-4 h-4 mr-2" />
                    Back to Call Log
                  </Button>
                </div>
              )}

              {activeScreen === 'settings' && (
                <SettingsScreen
                  settings={settings}
                  onSave={handleSaveSettings}
                  saved={settingsSaved}
                />
              )}
            </div>
          </main>
        </div>

        {/* Call Modal */}
        <CallModal
          open={callModalOpen}
          onClose={() => setCallModalOpen(false)}
          onStartCall={handleInitiateCall}
        />
      </div>
    </ErrorBoundary>
  )
}
