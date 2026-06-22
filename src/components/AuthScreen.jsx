import React from 'react';

export default function AuthScreen({ 
  auth, 
  handleLogin, 
  handleSignup 
}) {
  const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const {
    userRole,
    setUserRole,
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    customerLoginPhone,
    setCustomerLoginPhone,
    showSignup,
    setShowSignup,
    signupForm,
    setSignupForm,
    theme,
    setTheme,
    otpSent,
    enteredOtp,
    setEnteredOtp,
    otpTimer,
    triggerSendOtp,
    resetOtpState
  } = auth;

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'var(--bg-dark)',
      padding: '2rem'
    }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <img src="/logo.png" alt="Murali Mobility Taxi & Travels" style={{ height: '64px', width: 'auto', borderRadius: '8px', objectFit: 'contain', marginBottom: '0.5rem' }} />
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800', marginTop: '0.5rem', color: 'var(--text-main)' }}>
            Murali Mobility Taxi & Travels
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>Mobility & Booking Services</p>
        </div>

        {/* Portal selection tabs */}
        {!showSignup && isAdminPath && (
          <div style={{
            display: 'flex',
            backgroundColor: 'var(--bg-widget)',
            padding: '0.25rem',
            borderRadius: '10px',
            marginBottom: '1.5rem'
          }}>
            <button 
              type="button"
              onClick={() => setUserRole('admin')}
              style={{
                flex: 1,
                padding: '0.5rem',
                borderRadius: '8px',
                fontSize: '0.8rem',
                backgroundColor: userRole === 'admin' ? 'var(--bg-sidebar)' : 'transparent',
                color: userRole === 'admin' ? 'var(--primary)' : 'var(--text-muted)',
                boxShadow: userRole === 'admin' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                cursor: 'pointer',
                fontWeight: '600',
                border: 'none'
              }}
            >
              🔐 Admin
            </button>
            <button 
              type="button"
              onClick={() => setUserRole('driver')}
              style={{
                flex: 1,
                padding: '0.5rem',
                borderRadius: '8px',
                fontSize: '0.8rem',
                backgroundColor: userRole === 'driver' ? 'var(--bg-sidebar)' : 'transparent',
                color: userRole === 'driver' ? 'var(--primary)' : 'var(--text-muted)',
                boxShadow: userRole === 'driver' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                cursor: 'pointer',
                fontWeight: '600',
                border: 'none'
              }}
            >
              👨‍✈️ Driver
            </button>
          </div>
        )}

        {!showSignup ? (
          <form onSubmit={handleLogin}>
            {userRole === 'admin' ? (
              <>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '500' }}>Admin Email</label>
                  <input 
                    type="email" 
                    value={loginEmail} 
                    onChange={e => setLoginEmail(e.target.value)} 
                    placeholder="admin@murali.com"
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '500' }}>Password</label>
                  <input 
                    type="password" 
                    value={loginPassword} 
                    onChange={e => setLoginPassword(e.target.value)} 
                    placeholder="••••••••"
                    required
                  />
                </div>
              </>
            ) : userRole === 'driver' ? (
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '500' }}>Registered Mobile Number</label>
                <input 
                  type="text" 
                  value={customerLoginPhone} 
                  onChange={e => setCustomerLoginPhone(e.target.value)} 
                  placeholder="7654321098"
                  required
                />
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  Hint: Login with registered phone <code>7654321098</code> or <code>6543210987</code>.
                </p>
              </div>
            ) : (
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                {!otpSent ? (
                  <>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '500' }}>Email Address or Phone Number</label>
                    <input 
                      type="text" 
                      value={customerLoginPhone} 
                      onChange={e => setCustomerLoginPhone(e.target.value)} 
                      placeholder="john@example.com or 9876543210"
                      required
                    />
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                      Hint: Login with seed profile <code>john@example.com</code> or <code>jane@example.com</code>.
                    </p>
                  </>
                ) : (
                  <>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '500' }}>Enter 6-Digit OTP Sent to {customerLoginPhone}</label>
                    <input 
                      type="text" 
                      maxLength="6"
                      value={enteredOtp} 
                      onChange={e => setEnteredOtp(e.target.value.replace(/[^0-9]/g, ''))} 
                      placeholder="e.g. 123456"
                      style={{ textAlign: 'center', fontSize: '1.25rem', letterSpacing: '0.5rem', fontWeight: '700' }}
                      required
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
                      <button 
                        type="button" 
                        onClick={() => triggerSendOtp(customerLoginPhone)}
                        disabled={otpTimer > 0}
                        style={{ background: 'none', color: otpTimer > 0 ? 'var(--text-muted)' : 'var(--primary)', fontSize: '0.78rem', padding: 0 }}
                      >
                        {otpTimer > 0 ? `Resend OTP in ${otpTimer}s` : 'Resend OTP code'}
                      </button>
                      <button 
                        type="button" 
                        onClick={resetOtpState}
                        style={{ background: 'none', color: 'var(--danger)', fontSize: '0.78rem', padding: 0 }}
                      >
                        Change Phone
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
            >
              {!otpSent ? 'Send Verification OTP' : 'Verify & Sign In'}
            </button>

            {userRole === 'customer' && (
              <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>New rider? </span>
                <button type="button" onClick={() => setShowSignup(true)} style={{ background: 'none', color: 'var(--primary)', fontWeight: '700', padding: 0 }}>
                  Create account here
                </button>
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={handleSignup}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '1rem', color: 'var(--text-main)' }}>Register New Rider Profile</h3>
            
            {!otpSent ? (
              <>
                <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Full Name</label>
                  <input 
                    type="text" 
                    value={signupForm.name} 
                    onChange={e => setSignupForm({ ...signupForm, name: e.target.value })} 
                    placeholder="John Doe"
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Email Address</label>
                  <input 
                    type="email" 
                    value={signupForm.email} 
                    onChange={e => setSignupForm({ ...signupForm, email: e.target.value })} 
                    placeholder="john@example.com"
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Mobile Number</label>
                  <input 
                    type="text" 
                    value={signupForm.phone} 
                    onChange={e => setSignupForm({ ...signupForm, phone: e.target.value })} 
                    placeholder="9876543210"
                    required
                  />
                </div>
              </>
            ) : (
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '500' }}>Enter 6-Digit OTP Sent to {signupForm.phone}</label>
                <input 
                  type="text" 
                  maxLength="6"
                  value={enteredOtp} 
                  onChange={e => setEnteredOtp(e.target.value.replace(/[^0-9]/g, ''))} 
                  placeholder="e.g. 123456"
                  style={{ textAlign: 'center', fontSize: '1.25rem', letterSpacing: '0.5rem', fontWeight: '700' }}
                  required
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
                  <button 
                    type="button" 
                    onClick={() => triggerSendOtp(signupForm.phone)}
                    disabled={otpTimer > 0}
                    style={{ background: 'none', color: otpTimer > 0 ? 'var(--text-muted)' : 'var(--primary)', fontSize: '0.78rem', padding: 0 }}
                  >
                    {otpTimer > 0 ? `Resend OTP in ${otpTimer}s` : 'Resend OTP code'}
                  </button>
                  <button 
                    type="button" 
                    onClick={resetOtpState}
                    style={{ background: 'none', color: 'var(--danger)', fontSize: '0.78rem', padding: 0 }}
                  >
                    Back to Form
                  </button>
                </div>
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '0.75rem', marginTop: '1.25rem' }}
            >
              {!otpSent ? 'Register & Send OTP' : 'Verify & Register'}
            </button>

            <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Already have an account? </span>
              <button type="button" onClick={() => setShowSignup(false)} style={{ background: 'none', color: 'var(--primary)', fontWeight: '700', padding: 0 }}>
                Log In
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}
