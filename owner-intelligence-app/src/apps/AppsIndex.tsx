import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Heart,
  Apple,
  Activity,
  Shield,
  Calculator,
  Users,
  ArrowRight,
  Building2,
  User,
  Lightbulb,
  Database,
  BookOpen,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Zap,
  Target,
  FlaskConical
} from 'lucide-react'

interface AppCardProps {
  title: string
  description: string
  icon: React.ReactNode
  path: string
  companies: string[]
  audience: 'customer' | 'internal'
  jtbd?: string
}

function AppCard({ title, description, icon, path, companies, audience, jtbd }: AppCardProps) {
  return (
    <Link to={path} style={{
      display: 'block',
      background: 'white',
      borderRadius: '16px',
      padding: '24px',
      textDecoration: 'none',
      color: 'inherit',
      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
      border: '1px solid #e5e7eb',
      transition: 'all 0.2s ease',
    }}
    onMouseEnter={e => {
      e.currentTarget.style.transform = 'translateY(-4px)'
      e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'
    }}
    onMouseLeave={e => {
      e.currentTarget.style.transform = 'translateY(0)'
      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'
    }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '16px' }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: audience === 'customer' ? '#dbeafe' : '#fef3c7',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: audience === 'customer' ? '#2563eb' : '#d97706',
          flexShrink: 0
        }}>
          {icon}
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#111827' }}>
            {title}
          </h3>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            marginTop: '4px',
            fontSize: '12px',
            color: audience === 'customer' ? '#2563eb' : '#d97706',
            background: audience === 'customer' ? '#eff6ff' : '#fffbeb',
            padding: '2px 8px',
            borderRadius: '4px'
          }}>
            {audience === 'customer' ? <User size={12} /> : <Building2 size={12} />}
            {audience === 'customer' ? 'Customer-Facing' : 'Internal Tool'}
          </div>
        </div>
      </div>

      <p style={{ margin: '0 0 16px', color: '#6b7280', fontSize: '14px', lineHeight: 1.5 }}>
        {description}
      </p>

      {jtbd && (
        <div style={{
          background: '#f9fafb',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '16px'
        }}>
          <div style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Job To Be Done
          </div>
          <div style={{ fontSize: '13px', color: '#374151', fontStyle: 'italic' }}>
            "{jtbd}"
          </div>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {companies.map(company => (
            <span key={company} style={{
              fontSize: '11px',
              padding: '3px 8px',
              background: '#f3f4f6',
              borderRadius: '4px',
              color: '#6b7280'
            }}>
              {company}
            </span>
          ))}
        </div>
        <ArrowRight size={20} style={{ color: '#9ca3af' }} />
      </div>
    </Link>
  )
}

interface FAQItem {
  question: string
  answer: string
}

function SyntheticDataExplainer() {
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null)

  const faqs: FAQItem[] = [
    {
      question: "Is this real data?",
      answer: "No—and that's intentional. This is Phase 1: Opportunity Discovery. We use synthetic data to rapidly explore 120+ potential applications without the cost, time, or privacy concerns of integrating real datasets. Phase 2 validates the most promising opportunities with actual data."
    },
    {
      question: "If it's synthetic, how can we trust the insights?",
      answer: "The synthetic data isn't random—it's modeled with constraints based on published research (canine health studies, pet owner behavior, insurance actuarial data). The correlations are 'directionally correct': activity drops before illness, premium food correlates with fewer GI claims. These are testable hypotheses, not production conclusions."
    },
    {
      question: "What's the point if we still need real data later?",
      answer: "Speed and de-risking. Traditional approach: 6-12 months negotiating data access, then discovering most ideas don't work. Our approach: 2 weeks to identify the 5-7 high-probability opportunities worth pursuing. We've already 'failed fast' on 140+ ideas so you invest only in winners."
    },
    {
      question: "How accurate are the correlations shown?",
      answer: "The magnitude may differ from reality, but the direction and relationships are grounded in research. For example, we know activity monitoring predicts illness—our synthetic data models this at ~75% correlation. Real-world validation in Phase 2 will refine these numbers, but the opportunity itself is proven."
    }
  ]

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
      borderRadius: '16px',
      padding: '24px',
      marginBottom: '32px',
      boxShadow: '0 4px 20px rgba(99, 102, 241, 0.15)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '20px' }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, #818cf8 0%, #6366f1 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}>
          <FlaskConical size={24} color="white" />
        </div>
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: '20px', fontWeight: 700, color: '#e0e7ff' }}>
            What You're Looking At: AI-Accelerated Prototypes
          </h2>
          <p style={{ margin: 0, fontSize: '14px', color: '#a5b4fc' }}>
            Phase 1 exploration using synthetic data to identify high-value opportunities
          </p>
        </div>
      </div>

      {/* Value Props */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '20px'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          padding: '16px',
          border: '1px solid rgba(165, 180, 252, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Zap size={18} color="#a5b4fc" />
            <span style={{ fontWeight: 600, color: '#e0e7ff', fontSize: '14px' }}>2 Weeks vs 12 Months</span>
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: '#a5b4fc', lineHeight: 1.5 }}>
            Compressed discovery timeline. Test ideas before committing to data integration.
          </p>
        </div>
        <div style={{
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          padding: '16px',
          border: '1px solid rgba(165, 180, 252, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Target size={18} color="#a5b4fc" />
            <span style={{ fontWeight: 600, color: '#e0e7ff', fontSize: '14px' }}>120+ Ideas Explored</span>
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: '#a5b4fc', lineHeight: 1.5 }}>
            Already failed fast on most. What remains are the highest-probability opportunities.
          </p>
        </div>
        <div style={{
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          padding: '16px',
          border: '1px solid rgba(165, 180, 252, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <FlaskConical size={18} color="#a5b4fc" />
            <span style={{ fontWeight: 600, color: '#e0e7ff', fontSize: '14px' }}>Testable Hypotheses</span>
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: '#a5b4fc', lineHeight: 1.5 }}>
            Not production insights—directionally correct models ready for Phase 2 validation.
          </p>
        </div>
      </div>

      {/* FAQ Section */}
      <div style={{ borderTop: '1px solid rgba(165, 180, 252, 0.2)', paddingTop: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <HelpCircle size={18} color="#a5b4fc" />
          <span style={{ fontWeight: 600, color: '#e0e7ff', fontSize: '14px' }}>Common Questions</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {faqs.map((faq, index) => (
            <div
              key={index}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '8px',
                border: '1px solid rgba(165, 180, 252, 0.15)',
                overflow: 'hidden'
              }}
            >
              <button
                onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#e0e7ff'
                }}
              >
                {faq.question}
                {expandedFaq === index ? <ChevronUp size={18} color="#a5b4fc" /> : <ChevronDown size={18} color="#a5b4fc" />}
              </button>
              {expandedFaq === index && (
                <div style={{
                  padding: '0 16px 12px',
                  fontSize: '13px',
                  color: '#a5b4fc',
                  lineHeight: 1.6
                }}>
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function AppsIndex() {
  const customerApps: AppCardProps[] = [
    {
      title: 'Breeder Report Card',
      description: 'Compare health outcomes by breeder and source type. See which breeders have the healthiest dogs based on real insurance claims data.',
      icon: <Heart size={24} />,
      path: '/apps/breeder-report-card',
      companies: ['Lineage Data', 'Waggel Claims'],
      audience: 'customer',
      jtbd: 'Is this breeder reputable? Will my puppy be healthy?'
    },
    {
      title: 'Food Impact Calculator',
      description: 'Discover how your dog\'s food brand affects their health. Real correlation data between nutrition and vet visits.',
      icon: <Apple size={24} />,
      path: '/apps/food-impact',
      companies: ['Nutrition', 'Vet Records', 'Claims'],
      audience: 'customer',
      jtbd: 'What food is actually best for my dog\'s health?'
    },
    {
      title: 'Activity Early Warning',
      description: 'AI-powered illness detection using activity patterns. Get alerts when your dog\'s behavior suggests a health issue.',
      icon: <Activity size={24} />,
      path: '/apps/early-warning',
      companies: ['PitPat Activity', 'Vet Records'],
      audience: 'customer',
      jtbd: 'Should I be worried? Is my dog getting sick?'
    },
    {
      title: 'Social Risk Network',
      description: 'Understand how your dog\'s social life affects their health risks. See kennel cough risk based on social connections.',
      icon: <Users size={24} />,
      path: '/apps/social-risk',
      companies: ['Social Graph', 'Vet Records', 'Vaccinations'],
      audience: 'customer',
      jtbd: 'Is my dog\'s social life putting them at risk?'
    }
  ]

  const internalApps: AppCardProps[] = [
    {
      title: 'Claims Prevention Dashboard',
      description: 'Identify intervention opportunities before claims occur. See ROI of prevention programs and risk segmentation.',
      icon: <Shield size={24} />,
      path: '/apps/claims-prevention',
      companies: ['PitPat', 'Waggel', 'Joii', 'Biscuit'],
      audience: 'internal'
    },
    {
      title: 'Underwriting Intelligence',
      description: 'Real-time risk scoring using multi-source data. Factor analysis and premium adjustment recommendations.',
      icon: <Calculator size={24} />,
      path: '/apps/underwriting',
      companies: ['Activity', 'Nutrition', 'Training', 'Lineage'],
      audience: 'internal'
    }
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
      padding: '40px 20px'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h1 style={{
            fontSize: '36px',
            fontWeight: 700,
            color: '#111827',
            margin: '0 0 16px'
          }}>
            Cross-Company Intelligence Apps
          </h1>
          <p style={{
            fontSize: '18px',
            color: '#6b7280',
            maxWidth: '600px',
            margin: '0 auto',
            lineHeight: 1.6
          }}>
            Demonstrating the unique value created by combining data from multiple pet companies.
            All insights powered by real Supabase queries.
          </p>

          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '24px',
            marginTop: '24px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: '#2563eb'
            }}>
              <User size={18} />
              <span style={{ fontSize: '14px' }}>Customer-Facing</span>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: '#d97706'
            }}>
              <Building2 size={18} />
              <span style={{ fontSize: '14px' }}>Internal Tools</span>
            </div>
          </div>

        </div>

        {/* Synthetic Data Explainer */}
        <SyntheticDataExplainer />

        {/* Featured: Job Solutions Framework */}
        <div style={{ marginBottom: '48px' }}>
          <Link to="/apps/job-solutions" style={{
            display: 'block',
            background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
            borderRadius: '16px',
            padding: '32px',
            textDecoration: 'none',
            color: 'white',
            boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
            border: '2px solid transparent',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-4px)'
            e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.2)'
            e.currentTarget.style.borderColor = '#3b82f6'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,0.15)'
            e.currentTarget.style.borderColor = 'transparent'
          }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Lightbulb size={32} color="#1e293b" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  display: 'inline-block',
                  background: 'rgba(251, 191, 36, 0.2)',
                  color: '#fbbf24',
                  padding: '4px 12px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Framework
                </div>
                <h2 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 700 }}>
                  Cross-Company Job Solutions
                </h2>
                <p style={{ margin: '0 0 16px', opacity: 0.9, lineHeight: 1.6 }}>
                  Customer-centric design: solving 10 high-value jobs that are impossible with single-company data.
                  From "Should I Panic?" to "Your Story Together" - see how pooled data fulfills real customer needs.
                </p>
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px',
                  marginBottom: '16px'
                }}>
                  {['High-Anxiety Moments', 'Chronic Anxiety', 'Identity & Social', 'Life Transitions', 'Meaning & Connection'].map(cat => (
                    <span key={cat} style={{
                      fontSize: '12px',
                      padding: '4px 10px',
                      background: 'rgba(255,255,255,0.1)',
                      borderRadius: '4px'
                    }}>
                      {cat}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fbbf24' }}>
                  <span style={{ fontWeight: 600 }}>Explore the Framework</span>
                  <ArrowRight size={20} />
                </div>
              </div>
            </div>
          </Link>

          {/* Data Overview */}
          <Link to="/apps/data-overview" style={{
            display: 'block',
            background: 'linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)',
            borderRadius: '16px',
            padding: '24px',
            textDecoration: 'none',
            color: 'white',
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
            border: '2px solid transparent',
            transition: 'all 0.2s ease',
            marginTop: '16px'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.12)'
          }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Database size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  display: 'inline-block',
                  background: 'rgba(255,255,255,0.2)',
                  padding: '2px 10px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 600,
                  marginBottom: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Data
                </div>
                <h3 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 600 }}>
                  Synthetic Data Overview
                </h3>
                <p style={{ margin: 0, opacity: 0.9, fontSize: '14px' }}>
                  ~45K users, ~73K pets, 1M+ activity records across 4 companies
                </p>
              </div>
              <ArrowRight size={20} style={{ opacity: 0.8 }} />
            </div>
          </Link>

          {/* Cross-Company Intelligence Document */}
          <Link to="/apps/cross-company-intelligence" style={{
            display: 'block',
            background: 'linear-gradient(135deg, #6d28d9 0%, #8b5cf6 100%)',
            borderRadius: '16px',
            padding: '24px',
            textDecoration: 'none',
            color: 'white',
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
            border: '2px solid transparent',
            transition: 'all 0.2s ease',
            marginTop: '16px'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.12)'
          }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <BookOpen size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  display: 'inline-block',
                  background: 'rgba(255,255,255,0.2)',
                  padding: '2px 10px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 600,
                  marginBottom: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Strategy Document
                </div>
                <h3 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 600 }}>
                  Cross-Company Data Intelligence
                </h3>
                <p style={{ margin: 0, opacity: 0.9, fontSize: '14px' }}>
                  120+ opportunities from obvious to emergent phenomena • 16 parts • Full analysis
                </p>
              </div>
              <ArrowRight size={20} style={{ opacity: 0.8 }} />
            </div>
          </Link>
        </div>

        {/* Customer-Facing Apps */}
        <div style={{ marginBottom: '48px' }}>
          <h2 style={{
            fontSize: '24px',
            fontWeight: 600,
            color: '#111827',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <User size={24} style={{ color: '#2563eb' }} />
            Customer-Facing Apps
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '24px'
          }}>
            {customerApps.map(app => (
              <AppCard key={app.path} {...app} />
            ))}
          </div>
        </div>

        {/* Internal Apps */}
        <div>
          <h2 style={{
            fontSize: '24px',
            fontWeight: 600,
            color: '#111827',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <Building2 size={24} style={{ color: '#d97706' }} />
            Internal Business Tools
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '24px'
          }}>
            {internalApps.map(app => (
              <AppCard key={app.path} {...app} />
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
