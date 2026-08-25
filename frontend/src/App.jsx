import { useEffect, useState } from "react"
import { Routes, Route, useNavigate, Navigate, useLocation } from "react-router-dom"
import axios from "axios"
import Layout from "./components/Layout"
import Dashboard from "./pages/Dashboard"
import Login from "./components/Login"
import Signup from "./components/Signup"
import Income from "./pages/income"
import Expense from "./pages/Expense"
import Profile from "./pages/Profile"
import AIController from "./pages/AIController"
import AIChat from "./pages/AIChat"


const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:4000" : "https://expense-tracker-online-k6kc.onrender.com");


//to get transcation from local storage
const getTranscationFrom=()=>{
  const saved=localStorage.getItem("transcation");
  return saved?JSON.parse(saved):[] ;
};

const ProtectedRoute=({user,children})=>{
  const localToken=localStorage.getItem("token");
  const sessionToken=sessionStorage.getItem("token");
  const hasToken=localToken||sessionToken;

  if(!user || !hasToken){
    return <Navigate to="/login" replace/>;


  }
return children;

};

//to scroll to top

const ScrollToTop=()=>{
  const location=useLocation();
  useEffect(()=>{
    window.scrollTo({top:0,left:0,behavior:"auto"});
  },[location.pathname]

  );
  return null;
};


const App = () => {
const [user,setUser]=useState(null);
const [transcations,setTranscations]=useState([]);
const [isLoading,setIsLoading]=useState(true);
const navigate=useNavigate();


const clearAuth=()=>{
  try {
    localStorage.removeItem("user");
  localStorage.removeItem("token");
  sessionStorage.removeItem("user");  
  sessionStorage.removeItem("token"); 
  }
  catch (error) {
    console.error("Error clearing auth data:", error);
  }
  setUser(null);
};

  const persistAuth = (userObj, tokenStr, remember = false) => {
    try {
      if (remember) {
        if (userObj) localStorage.setItem("user", JSON.stringify(userObj));
        if (tokenStr) localStorage.setItem("token", tokenStr);
        sessionStorage.removeItem("user");
        sessionStorage.removeItem("token");
      } else {
        if (userObj) sessionStorage.setItem("user", JSON.stringify(userObj));
        if (tokenStr) sessionStorage.setItem("token", tokenStr);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
      setUser(userObj || null);
    } catch (err) {
      console.error("persistAuth error:", err);
    }
  };


const handleLogout=()=>{
  clearAuth();
  navigate("/login");
};

//to update the usedata
const updateUserData = (updatedUser)=>{
  setUser(updatedUser);
  const localToken=localStorage.getItem("token");
  const sessionToken=sessionStorage.getItem("token");

  if(localToken){
    localStorage.setItem("user",JSON.stringify(updatedUser));
  }else if(sessionToken){
    sessionStorage.setItem("user",JSON.stringify(updatedUser));
  }
};
// to load user detrails when unmounted
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const localUserRaw = localStorage.getItem("user");
        const sessionUserRaw = sessionStorage.getItem("user");
        const localToken = localStorage.getItem("token");
        const sessionToken = sessionStorage.getItem("token");

        const storedUser = localUserRaw ? JSON.parse(localUserRaw) : sessionUserRaw ?
          JSON.parse(sessionUserRaw) : null;
        const storedToken = localToken || sessionToken || null;

        const tokenFromLocal = !!localToken;
        if (storedUser) {
          if (isMounted) {
            setUser(storedUser);
            setIsLoading(false);
          }
          return;
        }
        if (storedToken) {
          try {
            const res = await axios.get(`${API_URL}/api/users/me`, {
              headers: { Authorization: `Bearer ${storedToken}` }
            });
            const profile = res.data;
            if (isMounted) {
              persistAuth(profile, storedToken, tokenFromLocal);
            }
          } catch (fetchErr) {
            console.warn("could not find profile with stored token :", fetchErr);
            if (isMounted) {
              clearAuth();
            }
          }
        }
      } catch (err) {
        console.error("error bootstrapping auth:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
          try {
            setTranscations(getTranscationFrom());
          } catch (txterr) {
            console.error("Error loading transaction:", txterr);
          }
        }
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("transcation", JSON.stringify(transcations));
    } catch (err) {
      console.error("error saving transcations:", err);
    }
  }, [transcations]);



const handleLogin = (userData, remember = false, tokenFromApi = null) => {
  persistAuth(userData, tokenFromApi, remember);
  navigate("/")
};
const handleSignup = (userData, remember = false, tokenFromApi = null) => {
  persistAuth(userData, tokenFromApi, remember);
  navigate("/")
};

  const addTransaction = (newTransaction) =>
    setTranscations((p) => [newTransaction, ...p]);
  const editTransaction = (id, updatedTransaction) =>
    setTranscations((p) =>
      p.map((t) => (t.id === id ? { ...updatedTransaction, id } : t)),
    );
  const deleteTransaction = (id) =>
    setTranscations((p) => p.filter((t) => t.id !== id));
  const refreshTransactions = () =>
    setTranscations(getTranscationFrom());


  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }



  return (
    <>
    <ScrollToTop/>
    <Routes>
      <Route path="/login" element={<Login onLogin={handleLogin}/>}/>
      <Route path="/signup" element={<Signup onSignup={handleSignup}/>} />
      <Route element={<ProtectedRoute user={user}>
        <Layout user={user} onLogout={handleLogout} 
        transcations={transcations}
         addTransaction={addTransaction}
         editTransaction={editTransaction}
         deleteTransaction={deleteTransaction}
         refreshTransactions={refreshTransactions}/>

      </ProtectedRoute>
        } >
        <Route path="/" element={<Dashboard />} 
         transcations={transcations}
         addTransaction={addTransaction}
         editTransaction={editTransaction}
         deleteTransaction={deleteTransaction}
         refreshTransactions={refreshTransactions}
         />
      <Route
      path="/income" element={
        <Income 
        transcations={transcations}
         addTransaction={addTransaction}
         editTransaction={editTransaction}
         deleteTransaction={deleteTransaction}
         refreshTransactions={refreshTransactions}
        />

      }
      />

      
      <Route
      path="/expense" element={
        <Expense 
        transcations={transcations}
         addTransaction={addTransaction}
         editTransaction={editTransaction}
         deleteTransaction={deleteTransaction}
         refreshTransactions={refreshTransactions}
        />

      }
      />
      <Route 
      path="/profile"
      element={
        <Profile user={user}
        onUpdateProfile={updateUserData}
        onLogout={handleLogout} />
      }
      />
      <Route path="/ai-controller" element={<AIController />} />
      <Route path="/ai-chat" element={<AIChat />} />

      </Route>
      <Route path="*" element={< Navigate to={user?"/":"/login"}replace/>} />

    </Routes>
    </>
  )
}

export default App