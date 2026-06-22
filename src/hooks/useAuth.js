import { useState, useEffect } from 'react';

export default function useAuth(customers = [], drivers = [], showToast = () => {}) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const [userRole, setUserRole] = useState(isAdminPath ? 'admin' : 'customer'); // default customer on /login, admin on /admin
  const [currentUser, setCurrentUser] = useState(null); // customer or driver object

  // Login inputs state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [customerLoginPhone, setCustomerLoginPhone] = useState('');
  
  // Register state
  const [showSignup, setShowSignup] = useState(false);
  const [signupForm, setSignupForm] = useState({ name: '', email: '', phone: '' });

  // OTP States for Customer Verification
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);

  // Theme settings state
  const [theme, setTheme] = useState(localStorage.getItem('murali_theme') || 'white');

  useEffect(() => {
    if (otpTimer > 0) {
      const interval = setInterval(() => {
        setOtpTimer(prev => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [otpTimer]);

  const triggerSendOtp = (phone) => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setOtpCode(code);
    setOtpSent(true);
    setOtpTimer(60);
    showToast(`🔒 [Murali Mobility Taxi & Travels] Your OTP is ${code}. Valid for 5 min.`, "success");
    console.log(`[SMS OTP Simulator] Code for ${phone} is ${code}`);
  };

  const resetOtpState = () => {
    setOtpSent(false);
    setOtpCode('');
    setEnteredOtp('');
    setOtpTimer(0);
  };

  useEffect(() => {
    const session = localStorage.getItem('murali_session');
    const role = localStorage.getItem('murali_role');
    const userJson = localStorage.getItem('murali_user');
    
    if (session === 'active') {
      setIsLoggedIn(true);
      if (role) setUserRole(role);
      if (userJson) setCurrentUser(JSON.parse(userJson));
    } else {
      const isAdminPath = window.location.pathname.startsWith('/admin');
      setUserRole(isAdminPath ? 'admin' : 'customer');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('murali_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (userRole === 'admin') {
      if (loginEmail === 'admin@murali.com' && loginPassword === 'admin123') {
        localStorage.setItem('murali_session', 'active');
        localStorage.setItem('murali_role', 'admin');
        setIsLoggedIn(true);
        showToast("Access granted. Control session established!");
        return true;
      } else {
        showToast("Invalid credentials. Hint: admin@murali.com / admin123", "error");
        return false;
      }
    } else if (userRole === 'driver') {
      const matching = drivers.find(d => 
        d.phone.replace(/[^0-9]/g, '') === customerLoginPhone.replace(/[^0-9]/g, '')
      );
      if (matching) {
        if (matching.status === 'Suspended') {
          showToast("Account suspended. Contact administration.", "error");
          return false;
        }
        localStorage.setItem('murali_session', 'active');
        localStorage.setItem('murali_role', 'driver');
        localStorage.setItem('murali_user', JSON.stringify(matching));
        setCurrentUser(matching);
        setIsLoggedIn(true);
        showToast(`Welcome back, Captain ${matching.name}!`);
        return true;
      } else {
        showToast("Driver profile not found. Verify phone number.", "error");
        return false;
      }
    } else {
      // Customer lookup by email or phone
      const matching = customers.find(c => 
        c.phone.replace(/[^0-9]/g, '') === customerLoginPhone.replace(/[^0-9]/g, '') ||
        c.email.toLowerCase() === customerLoginPhone.toLowerCase()
      );
      if (matching) {
        if (matching.status === 'Suspended') {
          showToast("Account suspended. Contact administration.", "error");
          return false;
        }
        if (!otpSent) {
          triggerSendOtp(matching.phone);
          return false;
        } else {
          if (enteredOtp === otpCode) {
            localStorage.setItem('murali_session', 'active');
            localStorage.setItem('murali_role', 'customer');
            localStorage.setItem('murali_user', JSON.stringify(matching));
            setCurrentUser(matching);
            setIsLoggedIn(true);
            resetOtpState();
            showToast(`Welcome back, ${matching.name}!`);
            return true;
          } else {
            showToast("Invalid OTP code. Please try again.", "error");
            return false;
          }
        }
      } else {
        showToast("Customer profile not found. Verify phone number or sign up.", "error");
        return false;
      }
    }
  };

  const handleSignupSubmit = async (e, onSignupSuccess = () => {}) => {
    e.preventDefault();
    if (!otpSent) {
      // Check if phone number is already registered
      const phoneClean = signupForm.phone.replace(/[^0-9]/g, '');
      const duplicate = customers.find(c => c.phone.replace(/[^0-9]/g, '') === phoneClean);
      if (duplicate) {
        showToast("Phone number already registered. Please log in.", "error");
        return false;
      }
      triggerSendOtp(signupForm.phone);
      return false;
    } else {
      if (enteredOtp !== otpCode) {
        showToast("Invalid OTP code. Please try again.", "error");
        return false;
      }
      try {
        const res = await fetch('/api/v1/travel/customers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(signupForm),
        });
        if (res.ok) {
          const data = await res.json();
          showToast("Registration successful! Logging you in...");
          setSignupForm({ name: '', email: '', phone: '' });
          setShowSignup(false);
          
          // Log in immediately
          localStorage.setItem('murali_session', 'active');
          localStorage.setItem('murali_role', 'customer');
          localStorage.setItem('murali_user', JSON.stringify(data));
          setCurrentUser(data);
          setIsLoggedIn(true);
          resetOtpState();
          onSignupSuccess(data);
          return true;
        } else {
          const err = await res.json();
          showToast(err.detail || "Failed to register profile", "error");
          return false;
        }
      } catch (err) {
        showToast("Error connecting to server", "error");
        return false;
      }
    }
  };

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const executeLogout = () => {
    localStorage.removeItem('murali_session');
    localStorage.removeItem('murali_role');
    localStorage.removeItem('murali_user');
    setIsLoggedIn(false);
    setCurrentUser(null);
    setLoginEmail('');
    setLoginPassword('');
    setCustomerLoginPhone('');
    setShowLogoutConfirm(false);
    showToast("Session closed safely.");
  };

  return {
    isLoggedIn,
    userRole,
    setUserRole,
    currentUser,
    setCurrentUser,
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
    handleLoginSubmit,
    handleSignupSubmit,
    handleLogout,
    showLogoutConfirm,
    setShowLogoutConfirm,
    executeLogout,
    otpSent,
    setOtpSent,
    otpCode,
    enteredOtp,
    setEnteredOtp,
    otpTimer,
    triggerSendOtp,
    resetOtpState
  };
}
