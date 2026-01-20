import React, { useState } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from './supabaseClient'

const AuthPage = ({ onAuthSuccess, onBack }) => {
  const { signIn, signUp } = useAuth()
  const [isLogin, setIsLogin] = useState(true)
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    interests: []
  })
  const [errors, setErrors] = useState({})

  const interestOptions = [
    'Adventure', 'Culture', 'Food', 'Nature', 'History', 'Art',
    'Photography', 'Shopping', 'Nightlife', 'Beach', 'Mountains',
    'Museums', 'Local Experiences', 'Architecture', 'Festivals'
  ]

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode)
    document.body.classList.toggle('dark-mode')
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const toggleInterest = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }))
  }

  const validateForm = () => {
    const newErrors = {}
    
    if (!formData.email) {
      newErrors.email = 'Email is required'
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid'
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }
    
    if (!isLogin && !formData.name) {
      newErrors.name = 'Name is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setLoading(true)
    
    try {
      if (isLogin) {
        const { data, error } = await signIn(formData.email, formData.password)
        if (error) throw error
        
        // Fetch user profile after successful login
        const { data: profile, error: profileError } = await supabase
          .from('traveller_profiles')
          .select('*')
          .eq('user_id', data.user.id)
          .single()

        if (profileError && profileError.code !== 'PGRST116') {
          console.error('Error fetching profile:', profileError)
        }

        onAuthSuccess?.(data.user, profile)
      } else {
        const { data, error } = await signUp(
          formData.email, 
          formData.password,
          {
            name: formData.name,
            interests: formData.interests
          }
        )
        
        if (error) throw error
        
        // Create traveller profile
        if (data.user) {
          const { error: profileError } = await supabase
            .from('traveller_profiles')
            .insert([
              {
                user_id: data.user.id,
                name: formData.name,
                email: formData.email,
                interests: formData.interests,
                created_at: new Date().toISOString()
              }
            ])

          if (profileError) {
            console.error('Error creating profile:', profileError)
          }
        }
        
        onAuthSuccess?.(data.user, {
          name: formData.name,
          email: formData.email,
          interests: formData.interests
        })
      }
    } catch (error) {
      setErrors({ submit: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark-mode' : ''}`}>
      {/* Header */}
      <div className="header-bar">
        <span className="logo" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <img
            src="/inno_logo.png"
            alt="Yatra AI Logo"
            style={{ height: "34px", width: "34px", objectFit: "contain" }}
          />
          Yatra AI
        </span>
        <span style={{ fontSize: "1.06rem", fontWeight: 600, color: "#247881" }}>
          {isLogin ? 'Welcome Back!' : 'Join Our Community!'}
        </span>
        <div className="header-controls" style={{ gap: 12, display: "flex", alignItems: "center" }}>
          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`theme-toggle-wrapper ${isDarkMode ? "active" : ""}`}
          >
            <span className="icon sun">☀</span>
            <span className="icon moon">🌙</span>
            <span className="knob" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="hero">
        <div className="hero-content">
          <h1>
            {isLogin ? 'Welcome Back to ' : 'Join '}
            <span style={{ color: '#17a976' }}>Yatra AI</span>
            {isLogin ? '!' : ' Community!'}
          </h1>
          <p className="ai-text">
            {isLogin 
              ? 'Sign in to access your travel history and personalized recommendations from our AI travel assistant.'
              : 'Create your account to start planning amazing trips with AI assistance. Your next adventure awaits!'
            }
          </p>
          <div className="market-tag" style={{ marginTop: '1rem' }}>
            {isLogin 
              ? '🎒 Access your saved trips • 🤖 Personalized recommendations • 🌍 Continue your journey'
              : '🚀 AI-powered planning • 📚 Save your trips • 🎯 Personalized experiences'
            }
          </div>
        </div>
      </div>

      {/* Auth Form */}
      <div className="form-glass-card wide-card">
        <div className="form-card-header">
          <div className="form-header-title">
            {isLogin ? 'Sign In' : 'Create Account'}
          </div>
          <div className="form-header-mini">
            {isLogin ? 'Access your travel dashboard' : 'Start your journey with us'}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Name (only for signup) */}
          {!isLogin && (
            <div className="form-block">
              <label>
                <span className="input-ico">👤</span>
                Full Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="modern-input"
                placeholder="Enter your full name"
                required
              />
              {errors.name && <div className="error-text">{errors.name}</div>}
            </div>
          )}

          {/* Email */}
          <div className="form-block">
            <label>
              <span className="input-ico">📧</span>
              Email Address
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className="modern-input"
              placeholder="Enter your email"
              required
            />
            {errors.email && <div className="error-text">{errors.email}</div>}
          </div>

          {/* Password */}
          <div className="form-block">
            <label>
              <span className="input-ico">🔐</span>
              Password
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className="modern-input"
              placeholder="Enter your password"
              required
            />
            {errors.password && <div className="error-text">{errors.password}</div>}
          </div>

          {/* Interests (only for signup) */}
          {!isLogin && (
            <div className="form-block interests-block">
              <label>
                <span className="input-ico">🎯</span>
                Travel Interests
              </label>
              <div className="interest-pills">
                {interestOptions.map((interest) => (
                  <div
                    key={interest}
                    className={`interest-pill ${
                      formData.interests.includes(interest) ? 'selected' : ''
                    }`}
                    onClick={() => toggleInterest(interest)}
                  >
                    {interest}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="plan-btn-block">
            <button
              type="submit"
              className={`modern-cta-btn ${loading ? 'opacity-50' : ''}`}
              disabled={loading}
            >
              {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
            </button>
          </div>

          {/* Error Display */}
          {errors.submit && (
            <div className="form-card-footer" style={{ color: '#ef4444', background: '#fee' }}>
              {errors.submit}
            </div>
          )}
        </form>

        {/* Toggle Login/Signup */}
        <div className="form-card-footer">
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin)
                setFormData({ email: '', password: '', name: '', interests: [] })
                setErrors({})
              }}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: '#17a976', 
                textDecoration: 'underline',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              {isLogin ? 'Sign up here' : 'Sign in here'}
            </button>
          </div>
          
          {/* Back to main page */}
          <div style={{ textAlign: 'center', borderTop: '1px solid #e0e0e0', paddingTop: '1rem' }}>
            <button
              type="button"
              onClick={onBack || (() => window.location.reload())}
              style={{ 
                background: 'none', 
                border: '1px solid #17a976', 
                color: '#17a976', 
                padding: '0.5rem 1rem',
                borderRadius: '0.75rem',
                cursor: 'pointer',
                fontWeight: '500',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.target.style.background = '#17a976'
                e.target.style.color = 'white'
              }}
              onMouseOut={(e) => {
                e.target.style.background = 'none'
                e.target.style.color = '#17a976'
              }}
            >
              ← Continue as Guest
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthPage