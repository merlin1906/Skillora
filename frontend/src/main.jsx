import React,{useState,useEffect,createContext,useContext} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,useNavigate,useLocation,Routes,Route,Navigate,Link} from 'react-router-dom';
import axios from 'axios';
import {LayoutDashboard,FolderKanban,Users,BriefcaseBusiness,WalletCards,MessageSquare,Bell,Settings,LogOut,Plus,Search,CheckCircle2,XCircle,Clock3,Menu,Star,Upload,ShieldCheck} from 'lucide-react';
import './styles.css';

const api=axios.create({baseURL:import.meta.env.VITE_API_BASE_URL||'http://localhost:8080/api'});
api.interceptors.request.use(c=>{const t=localStorage.getItem('skillora_token');if(t)c.headers.Authorization=`Bearer ${t}`;return c});

const AuthContext=createContext(null);
const useAuth=()=>useContext(AuthContext);

function AuthProvider({children}){
    const [user,setUser]=useState(()=>{
        try{
            return JSON.parse(localStorage.getItem('skillora_user'))
        }catch{
            return null
        }
    });

    const [loading,setLoading]=useState(false);

    const login=async(form)=>{
        setLoading(true);
        try{
            const r=await api.post('/auth/login',form);
            const d=r.data.data;
            localStorage.setItem('skillora_token',d.token);
            localStorage.setItem('skillora_user',JSON.stringify(d));
            setUser(d);
            return d
        }finally{
            setLoading(false)
        }
    };

    const register=async(form)=>{
        setLoading(true);
        try{
            return (await api.post('/auth/register',form)).data
        }finally{
            setLoading(false)
        }
    };

    const logout=()=>{
        localStorage.removeItem('skillora_token');
        localStorage.removeItem('skillora_user');
        setUser(null)
    };

    return <AuthContext.Provider value={{user,login,register,logout,loading}}>
        {children}
    </AuthContext.Provider>
}

function Protected({role,children}){
    const {user}=useAuth();

    if(!user)
        return <Navigate to="/login" replace/>;

    if(role&&user.role!==role)
        return <Navigate to="/unauthorized" replace/>;

    return children
}

const rolePath=r=>r==='ADMIN'?'/admin/dashboard':r==='CLIENT'?'/client/dashboard':'/freelancer/dashboard';

function App(){
    return <Routes>
        <Route path="/" element={<Landing/>}/>
        <Route path="/login" element={<Login/>}/>
        <Route path="/register" element={<Register/>}/>
        <Route path="/unauthorized" element={
            <Simple
                title="Access denied"
                text="You do not have permission to view this page."
            />
        }/>

        <Route
            path="/notifications"
            element={
                <Protected>
                    <Notifications />
                </Protected>
            }
        />
        <Route
            path="/profile"
            element={
                <Protected>
                    <ProfilePage />
                </Protected>
            }
        />

        <Route path="/admin/*" element={
            <Protected role="ADMIN">
                <Shell role="ADMIN"/>
            </Protected>
        }/>

        <Route path="/client/*" element={
            <Protected role="CLIENT">
                <Shell role="CLIENT"/>
            </Protected>
        }/>

        <Route path="/freelancer/*" element={
            <Protected role="FREELANCER">
                <Shell role="FREELANCER"/>
            </Protected>
        }/>

        <Route path="*" element={
            <Simple
                title="Page not found"
                text="The page you requested does not exist."
            />
        }/>
    </Routes>
}

function Landing(){
    return <div className="landing">
        <nav className="top">
            <Link className="brand" to="/">skillora<span>.</span></Link>
            <div>
                <Link to="/login" className="ghost">Sign in</Link>
                <Link to="/register" className="btn">Get started</Link>
            </div>
        </nav>

        <section className="hero">
            <div>
                <span className="eyebrow">THE FREELANCE MARKETPLACE</span>
                <h1>Great work starts with the right people.</h1>
                <p>
                    Skillora connects ambitious clients with skilled freelancers
                    to turn ideas into finished work.
                </p>

                <div className="heroBtns">
                    <Link className="btn" to="/register">Start a project</Link>
                    <Link className="ghost" to="/register">
                        Become a freelancer →
                    </Link>
                </div>
            </div>

            <div className="heroCard">
                <div className="mini">Live marketplace</div>
                <h3>Build. Collaborate. Deliver.</h3>

                <div className="metric">
                    <b>2,480+</b>
                    <span>active projects</span>
                </div>

                <div className="metric">
                    <b>8,900+</b>
                    <span>verified freelancers</span>
                </div>
            </div>
        </section>

        <section className="features">
            <Feature
                title="Post projects"
                text="Describe the work, budget and deadline."
            />
            <Feature
                title="Find talent"
                text="Review proposals and choose the best fit."
            />
            <Feature
                title="Deliver securely"
                text="Track work, files, payments and reviews."
            />
        </section>
    </div>
}

function Feature({title,text}){
    return <div className="feature">
        <div className="icon">
            <CheckCircle2/>
        </div>
        <h3>{title}</h3>
        <p>{text}</p>
    </div>
}

function Login(){
    const {login,loading}=useAuth();
    const nav=useNavigate();
    const [f,setF]=useState({email:'',password:''});
    const [err,setErr]=useState('');

    const submit=async e=>{
        e.preventDefault();
        setErr('');

        try{
            const d=await login(f);
            nav(rolePath(d.role))
        }catch(e){
            setErr(
                e.response?.data?.message ||
                'Login failed. Check your backend and credentials.'
            )
        }
    };

    return <Auth
        title="Welcome back"
        subtitle="Sign in to your Skillora workspace"
    >
        <form onSubmit={submit}>
            {err&&<div className="error">{err}</div>}

            <Field
                label="Email"
                value={f.email}
                onChange={v=>setF({...f,email:v})}
                type="email"
            />

            <Field
                label="Password"
                value={f.password}
                onChange={v=>setF({...f,password:v})}
                type="password"
            />

            <button className="btn full" disabled={loading}>
                {loading?'Signing in…':'Sign in'}
            </button>
        </form>

        <p className="switch">
            New to Skillora? <Link to="/register">Create an account</Link>
        </p>
    </Auth>
}

function Register(){
    const {register,loading}=useAuth();
    const nav=useNavigate();

    const [f,setF]=useState({
        name:'',
        email:'',
        password:'',
        phone:'',
        role:'CLIENT',
        skills:'',
        experienceYears:0,
        bio:''
    });

    const [err,setErr]=useState('');

    const submit=async e=>{
        e.preventDefault();
        setErr('');

        try{
            await register(f);
            nav('/login')
        }catch(e){
            setErr(
                e.response?.data?.message ||
                'Registration failed'
            )
        }
    };

    return <Auth
        title="Create your account"
        subtitle="Choose how you want to use Skillora"
    >
        <form onSubmit={submit}>
            {err&&<div className="error">{err}</div>}

            <Field
                label="Full name"
                value={f.name}
                onChange={v=>setF({...f,name:v})}
            />

            <Field
                label="Email"
                value={f.email}
                onChange={v=>setF({...f,email:v})}
                type="email"
            />

            <Field
                label="Password"
                value={f.password}
                onChange={v=>setF({...f,password:v})}
                type="password"
            />

            <Field
                label="Phone"
                value={f.phone}
                onChange={v=>setF({...f,phone:v})}
            />

            <label>
                Account type
                <select
                    value={f.role}
                    onChange={e=>setF({...f,role:e.target.value})}
                >
                    <option value="CLIENT">Client</option>
                    <option value="FREELANCER">Freelancer</option>
                </select>
            </label>

            {f.role==='FREELANCER'&&<>
                <Field
                    label="Skills"
                    value={f.skills}
                    onChange={v=>setF({...f,skills:v})}
                    placeholder="React, Java, UI/UX"
                />

                <Field
                    label="Experience (years)"
                    value={f.experienceYears}
                    onChange={v=>setF({
                        ...f,
                        experienceYears:Number(v)
                    })}
                    type="number"
                />

                <label>
                    Bio
                    <textarea
                        value={f.bio}
                        onChange={e=>setF({
                            ...f,
                            bio:e.target.value
                        })}
                    />
                </label>
            </>}

            <button className="btn full" disabled={loading}>
                {loading?'Creating…':'Create account'}
            </button>
        </form>

        <p className="switch">
            Already have an account? <Link to="/login">Sign in</Link>
        </p>
    </Auth>
}

function Field({label,value,onChange,type='text',placeholder}){
    return <label>
        {label}
        <input
            type={type}
            value={value}
            placeholder={placeholder}
            onChange={e=>onChange(e.target.value)}
            required
        />
    </label>
}

function Auth({title,subtitle,children}){
    return <div className="auth">
        <div className="authSide">
            <Link className="brand" to="/">
                skillora<span>.</span>
            </Link>

            <div>
                <span className="eyebrow">
                    ONE PLATFORM. THREE ROLES.
                </span>

                <h1>Turn skills into outcomes.</h1>

                <p>
                    Projects, proposals, collaboration and delivery —
                    all in one workspace.
                </p>
            </div>
        </div>

        <div className="authForm">
            <div className="formBox">
                <h2>{title}</h2>
                <p>{subtitle}</p>
                {children}
            </div>
        </div>
    </div>
}

function Shell({role}){
    const nav=useNavigate();
    const {user,logout}=useAuth();
    const [mobile,setMobile]=useState(false);
    const [profileMenuOpen,setProfileMenuOpen]=useState(false);
    const [unreadCount,setUnreadCount]=useState(0);

    useEffect(()=>{
        const loadUnreadNotifications = async()=>{
            try{
                const res=await api.get('/notifications');
                const list=res.data.data || [];
                setUnreadCount(list.filter(n=>!n.isRead).length);
            }catch(err){
                console.error('Failed to load notifications:',err);
            }
        };

        loadUnreadNotifications();

        const timer=setInterval(loadUnreadNotifications,5000);

        return ()=>clearInterval(timer);
    },[]);

    const base=
        role==='ADMIN'
            ?'/admin'
            :role==='CLIENT'
                ?'/client'
                :'/freelancer';

    const menus=
        role==='ADMIN'
        ?[
            ['Dashboard','/admin/dashboard',LayoutDashboard],
            ['Users','/admin/users',Users],
            ['Freelancers','/admin/freelancers',BriefcaseBusiness],
            ['Projects','/admin/projects',FolderKanban],
            ['Payments','/admin/payments',WalletCards],
            ['Complaints','/admin/complaints',ShieldCheck]
        ]
        :role==='CLIENT'
        ?[
            ['Dashboard','/client/dashboard',LayoutDashboard],
            ['My Projects','/client/projects',FolderKanban],
            ['Post Project','/client/projects/create',Plus],
            ['Payments','/client/payments',WalletCards],
            ['Complaints','/client/complaints',ShieldCheck],

            // ADDED: Client messages route
            ['Messages',`${base}/messages`,MessageSquare]
        ]
        :[
            ['Dashboard','/freelancer/dashboard',LayoutDashboard],
            ['Browse Projects','/freelancer/projects',FolderKanban],
            ['My Proposals','/freelancer/proposals',BriefcaseBusiness],
            ['Active Projects','/freelancer/active',Clock3],
            ['Earnings','/freelancer/earnings',WalletCards],

            // ADDED: Freelancer reviews route
            ['Reviews','/freelancer/reviews',Star],

            // Freelancer complaints
            ['Complaints','/freelancer/complaints',ShieldCheck],

            // ADDED: Freelancer messages route
            ['Messages',`${base}/messages`,MessageSquare]
        ];

    return <div className={`app role-${role.toLowerCase()}`}>
        <aside className={mobile?'sidebar open':'sidebar'}>

            <Link className="brand sidebrand" to={base}>
                skillora<span>.</span>
            </Link>

            <div className="role">{role}</div>

            {menus.map(([n,p,I])=>
                <Link
                    onClick={()=>setMobile(false)}
                    className="navItem"
                    key={p}
                    to={p}
                >
                    <I size={18}/>
                    {n}
                </Link>
            )}

            <div className="sideBottom">
                <Link
                    className="navItem"
                    to="/notifications"
                >
                    <Bell size={18}/>
                    Notifications
                </Link>

                <button
                    className="navItem logout"
                    onClick={()=>{
                        logout();
                        nav('/login')
                    }}
                >
                    <LogOut size={18}/>
                    Logout
                </button>
            </div>
        </aside>

        <main className="main">
            <header className="header">
                <button
                    className="menuBtn"
                    onClick={()=>setMobile(!mobile)}
                >
                    <Menu/>
                </button>

                <div>
                    <b>
                        {
                            role==='ADMIN'
                            ?'Admin Workspace'
                            :role==='CLIENT'
                                ?'Client Workspace'
                                :'Freelancer Workspace'
                        }
                    </b>

                    <span>{user?.name}</span>
                </div>

                <div className="headerRight">
                    <Link
                        to="/notifications"
                        title="Notifications"
                        aria-label="Notifications"
                        style={{
                            position:'relative',
                            display:'flex',
                            alignItems:'center',
                            justifyContent:'center',
                            width:'40px',
                            height:'40px',
                            borderRadius:'50%',
                            color:'inherit',
                            textDecoration:'none',
                            cursor:'pointer'
                        }}
                    >
                        <Bell size={19}/>

                        {unreadCount > 0 && (
                            <span
                                style={{
                                    position:'absolute',
                                    top:'-2px',
                                    right:'-2px',
                                    minWidth:'18px',
                                    height:'18px',
                                    padding:'0 5px',
                                    borderRadius:'999px',
                                    background:'#ef4444',
                                    color:'#ffffff',
                                    fontSize:'10px',
                                    fontWeight:800,
                                    display:'flex',
                                    alignItems:'center',
                                    justifyContent:'center',
                                    border:'2px solid #ffffff',
                                    boxSizing:'border-box'
                                }}
                            >
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </Link>

                    <div style={{position:'relative'}}>
                        <button
                            type="button"
                            onClick={()=>setProfileMenuOpen(v=>!v)}
                            aria-label="Open profile menu"
                            style={{
                                border:'none',
                                background:'transparent',
                                padding:0,
                                cursor:'pointer'
                            }}
                        >
                            <div className="avatar">
                                {user?.name?.[0]?.toUpperCase()}
                            </div>
                        </button>

                        {profileMenuOpen && (
                            <div
                                style={{
                                    position:'absolute',
                                    top:'48px',
                                    right:0,
                                    width:'210px',
                                    background:'#fff',
                                    border:'1px solid #e5e7eb',
                                    borderRadius:'14px',
                                    padding:'10px',
                                    boxShadow:'0 14px 32px rgba(15,23,42,.16)',
                                    zIndex:1000
                                }}
                            >
                                <div style={{
                                    padding:'10px 12px',
                                    borderBottom:'1px solid #eef0f4',
                                    marginBottom:'6px'
                                }}>
                                    <strong style={{display:'block'}}>
                                        {user?.name || 'User'}
                                    </strong>
                                    <span style={{
                                        display:'block',
                                        marginTop:'4px',
                                        fontSize:'12px',
                                        color:'#64748b',
                                        wordBreak:'break-word'
                                    }}>
                                        {user?.email || ''}
                                    </span>
                                    <span style={{
                                        display:'inline-block',
                                        marginTop:'7px',
                                        fontSize:'11px',
                                        fontWeight:700,
                                        color:'#4f46e5'
                                    }}>
                                        {user?.role || role}
                                    </span>
                                </div>

                                <Link
                                    to="/profile"
                                    onClick={()=>setProfileMenuOpen(false)}
                                    style={{
                                        display:'block',
                                        padding:'10px 12px',
                                        borderRadius:'9px',
                                        textDecoration:'none',
                                        color:'#172033',
                                        fontSize:'14px'
                                    }}
                                >
                                    Profile
                                </Link>

                                <button
                                    type="button"
                                    onClick={()=>{
                                        setProfileMenuOpen(false);
                                        logout();
                                    }}
                                    style={{
                                        width:'100%',
                                        textAlign:'left',
                                        padding:'10px 12px',
                                        border:'none',
                                        background:'transparent',
                                        borderRadius:'9px',
                                        color:'#dc2626',
                                        cursor:'pointer',
                                        fontSize:'14px'
                                    }}
                                >
                                    Logout
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <div className="content">
                <Routes>

                    <Route
                        path="dashboard"
                        element={<Dashboard role={role}/>}
                    />

                    {/* ADDED: Messages route */}
                    <Route
                        path="messages"
                        element={<Messages/>}
                    />

                    {role==='CLIENT'&&<>
                        <Route
                            path="projects"
                            element={<Projects role={role}/>}
                        />

                        <Route
                            path="projects/create"
                            element={<CreateProject/>}
                        />

                        <Route
                            path="projects/:id"
                            element={<ProjectDetails role={role}/>}
                        />

                        <Route
                            path="payments"
                            element={<Payments/>}
                        />

                        <Route
                            path="complaints"
                            element={<Complaints role={role}/>}
                        />
                    </>}

                    {role==='FREELANCER'&&<>
                        <Route
                            path="projects"
                            element={<Projects role={role}/>}
                        />

                        <Route
                            path="projects/:id"
                            element={<ProjectDetails role={role}/>}
                        />

                        <Route
                            path="proposals"
                            element={<Proposals/>}
                        />

                        <Route
                            path="active"
                            element={<Active/>}
                        />

                        <Route
                            path="earnings"
                            element={<Payments/>}
                        />

                        <Route
                            path="reviews"
                            element={<FreelancerReviews/>}
                        />

                        <Route
                            path="complaints"
                            element={<Complaints role={role}/>}
                        />
                    </>}

                    {role==='ADMIN'&&<>
                        <Route
                            path="users"
                            element={<UsersPage/>}
                        />

                        <Route
                            path="freelancers"
                            element={<Freelancers/>}
                        />

                        <Route
                            path="projects"
                            element={<Projects role={role}/>}
                        />

                        <Route
                            path="payments"
                            element={<Payments/>}
                        />

                        <Route
                            path="complaints"
                            element={<Complaints role={role}/>} 
                        />
                    </>}

                    <Route
                        path="*"
                        element={<Navigate to="dashboard" replace/>}
                    />

                </Routes>
            </div>
        </main>
    </div>
}

function Dashboard({role}){
    const [stats,setStats]=useState({});
    const {user}=useAuth();

    useEffect(()=>{
        if(role === 'ADMIN'){
            api.get('/admin/stats')
                .then(r=>setStats(r.data.data || {}))
                .catch(err=>console.error('Admin stats error:',err));
        } else if(role === 'CLIENT'){
            Promise.allSettled([
                api.get('/projects'),
                api.get('/payments')
            ])
                .then(([projectRes,paymentRes])=>{
                    const allProjects =
                        projectRes.status === 'fulfilled'
                            ? projectRes.value.data.data || []
                            : [];

                    const myProjects = allProjects.filter(
                        p=>String(p.clientId)===String(user?.profileId)
                    );

                    const completed = myProjects.filter(
                        p=>p.status === 'COMPLETED'
                    ).length;

                    const active = myProjects.filter(
                        p=>p.status === 'IN_PROGRESS'
                    ).length;

                    setStats({
                        count:myProjects.length,
                        active,
                        completed
                    });

                    if(paymentRes.status === 'rejected'){
                        console.error(
                            'Payments API failed:',
                            paymentRes.reason
                        );
                    }
                });
        } else {
            Promise.allSettled([
                api.get('/projects'),
                api.get('/proposals/my'),
                api.get('/payments')
            ])
                .then(([projectRes,proposalRes,paymentRes])=>{
                    const allProjects =
                        projectRes.status === 'fulfilled'
                            ? projectRes.value.data.data || []
                            : [];

                    const allProposals =
                        proposalRes.status === 'fulfilled'
                            ? proposalRes.value.data.data || []
                            : [];

                    const allPayments =
                        paymentRes.status === 'fulfilled'
                            ? paymentRes.value.data.data || []
                            : [];

                    const earnings = allPayments
                        .filter(p=>p.status === 'PAID')
                        .reduce(
                            (sum,p)=>sum + Number(p.amount || 0),
                            0
                        );

                    setStats({
                        count:allProjects.length,
                        applications:allProposals.length,
                        earnings,
                        messages:'—',
                        marketplace:allProjects
                            .filter(p=>p.status !== 'COMPLETED')
                            .slice(0,6)
                    });

                    if(paymentRes.status === 'rejected'){
                        console.error(
                            'Payments API failed:',
                            paymentRes.reason
                        );
                    }
                });
        }
    },[role,user?.profileId]);

    if(role==='ADMIN')
        return <>
            <PageHead
                eyebrow="OVERVIEW"
                title="Good to see you, Admin."
                text="Monitor the marketplace from one place."
            />

            <div className="stats">
                {
                    [
                        ['Users',stats.users ?? 0],
                        ['Clients',stats.clients ?? 0],
                        ['Freelancers',stats.freelancers ?? 0],
                        ['Projects',stats.projects ?? 0],
                        ['Active',stats.activeProjects ?? 0],
                        ['Revenue',`₹${stats.revenue || 0}`]
                    ].map(x=>
                        <Stat
                            key={x[0]}
                            a={x[0]}
                            b={x[1]}
                        />
                    )
                }
            </div>

            <Panel title="Platform health">
                <div
                    style={{
                        display:'grid',
                        gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',
                        gap:'14px'
                    }}
                >
                    <div className="stat">
                        <span>Total users</span>
                        <strong>{stats.users ?? 0}</strong>
                        <small style={{color:'#64748b'}}>
                            {stats.clients ?? 0} clients · {stats.freelancers ?? 0} freelancers
                        </small>
                    </div>

                    <div className="stat">
                        <span>Projects</span>
                        <strong>{stats.projects ?? 0}</strong>
                        <small style={{color:'#64748b'}}>
                            {stats.activeProjects ?? 0} active · {stats.completedProjects ?? 0} completed
                        </small>
                    </div>

                    <div className="stat">
                        <span>Complaints</span>
                        <strong>{stats.complaints ?? 0}</strong>
                        <small style={{color:'#64748b'}}>
                            Support cases on the platform
                        </small>
                    </div>

                    <div className="stat">
                        <span>Revenue</span>
                        <strong>₹{stats.revenue || 0}</strong>
                        <small style={{color:'#64748b'}}>
                            Total paid project value
                        </small>
                    </div>
                </div>

                <div
                    style={{
                        marginTop:'18px',
                        padding:'16px',
                        border:'1px solid #e5e7eb',
                        borderRadius:'14px',
                        background:'#f8fafc',
                        display:'flex',
                        alignItems:'center',
                        justifyContent:'space-between',
                        gap:'14px',
                        flexWrap:'wrap'
                    }}
                >
                    <div>
                        <strong style={{display:'block',fontSize:'16px'}}>
                            Skillora platform status
                        </strong>
                        <span style={{color:'#64748b',fontSize:'14px'}}>
                            Live metrics are connected to the admin API.
                        </span>
                    </div>

                    <span
                        className="badge"
                        style={{
                            display:'inline-flex',
                            alignItems:'center',
                            gap:'6px'
                        }}
                    >
                        <CheckCircle2 size={14}/>
                        HEALTHY
                    </span>
                </div>

                <div style={{marginTop:'16px',display:'flex',gap:'10px',flexWrap:'wrap'}}>
                    <Link className="btn" to="/admin/complaints">
                        <ShieldCheck size={16}/>
                        View complaints
                    </Link>

                    <Link className="ghost small" to="/admin/projects">
                        View projects
                    </Link>
                </div>
            </Panel>
        </>;

    return <>
        <PageHead
            eyebrow={
                role==='CLIENT'
                ?'CLIENT DASHBOARD'
                :'FREELANCER DASHBOARD'
            }
            title={
                role==='CLIENT'
                ?'Bring your next idea to life.'
                :'Find work worth doing.'
            }
            text={
                role==='CLIENT'
                ?'Post a project and manage your delivery.'
                :'Discover projects, send proposals and grow your portfolio.'
            }
        />

        <div className="stats">
            <Stat
                a="Projects"
                b={stats.count||0}
            />
            <Stat
                a={role==='CLIENT'?'Active':'Applications'}
                b={
                    role==='CLIENT'
                        ?(stats.active ?? '—')
                        :(stats.applications ?? '—')
                }
            />
            <Stat
                a={role==='CLIENT'?'Completed':'Earnings'}
                b={
                    role==='FREELANCER'
                        ?`₹${stats.earnings || 0}`
                        :(stats.completed ?? '—')
                }
            />
            <Stat
                a="Messages"
                b={stats.messages ?? '—'}
            />
        </div>

        <Panel
            title={
                role==='CLIENT'
                ?'Your workspace'
                :'Marketplace'
            }
        >
            {role==='FREELANCER' ? (
                stats.marketplace?.length ? (
                    <div className="grid">
                        {stats.marketplace.map(p => (
                            <Link
                                key={p.id}
                                className="project"
                                to={`/freelancer/projects/${p.id}`}
                            >
                                <div className="projectTop">
                                    <span className="badge">
                                        {p.status}
                                    </span>
                                    <b>₹{p.budget}</b>
                                </div>

                                <h3>{p.title}</h3>

                                <p>{p.description}</p>

                                <div className="projectMeta">
                                    <span>{p.categoryName}</span>
                                    <span>Due {p.deadline}</span>
                                </div>

                                <div style={{marginTop:'14px'}}>
                                    <span className="btn">
                                        View Project
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="empty">
                        <h3>No projects available</h3>
                        <p>
                            New client projects will appear here.
                        </p>
                    </div>
                )
            ) : (
                <div className="empty">
                    Your project activity will appear here.
                </div>
            )}
        </Panel>
    </>
}

function Stat({a,b}){
    return <div className="stat">
        <span>{a}</span>
        <strong>{b}</strong>
    </div>
}

function PageHead({eyebrow,title,text,action}){
    return <div className="pageHead">
        <div>
            <span className="eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
            <p>{text}</p>
        </div>
        {action}
    </div>
}

function Panel({title,children}){
    return <section className="panel">
        <div className="panelHead">
            <h3>{title}</h3>
        </div>
        {children}
    </section>
}

function Projects({role}){
    const [items,setItems]=useState([]);
    const [q,setQ]=useState('');

    useEffect(()=>{
        api.get('/projects')
            .then(r=>setItems(r.data.data))
            .catch(()=>{})
    },[]);

    const {user}=useAuth();

    const owned=
        role==='CLIENT'
        ?items.filter(p=>p.clientId===user?.profileId)
        :items;

    const shown=owned.filter(p=>
        (p.title+p.description+p.categoryName)
        .toLowerCase()
        .includes(q.toLowerCase())
    );

    return <>
        <PageHead
            eyebrow={role==='ADMIN'?'ADMIN':'PROJECTS'}
            title={role==='CLIENT'?'My projects':'Explore projects'}
            text="Keep project scope, budget and delivery details clear."
            action={
                role==='CLIENT'
                ?<Link
                    className="btn"
                    to="/client/projects/create"
                >
                    <Plus size={17}/>
                    New project
                </Link>
                :null
            }
        />

        <div className="toolbar">
            <div className="search">
                <Search size={18}/>
                <input
                    placeholder="Search projects…"
                    value={q}
                    onChange={e=>setQ(e.target.value)}
                />
            </div>
        </div>

        <div className="grid">
            {shown.map(p=>
                <Link
                    className="project"
                    to={
                        role==='CLIENT'
                        ?`/client/projects/${p.id}`
                        :`/freelancer/projects/${p.id}`
                    }
                    key={p.id}
                >
                    <div className="projectTop">
                        <span className="badge">{p.status}</span>
                        <b>₹{p.budget}</b>
                    </div>

                    <h3>{p.title}</h3>
                    <p>{p.description}</p>

                    <div className="projectMeta">
                        <span>{p.categoryName}</span>
                        <span>Due {p.deadline}</span>
                    </div>
                </Link>
            )}

            {!shown.length&&
                <div className="empty">
                    No projects found.
                </div>
            }
        </div>
    </>
}

function CreateProject(){
    const nav=useNavigate();
    const [cats,setCats]=useState([]);

    const [f,setF]=useState({
        title:'',
        description:'',
        requiredSkills:'',
        budget:'',
        deadline:'',
        projectType:'Fixed Price',
        categoryId:''
    });

    const [err,setErr]=useState('');

    useEffect(()=>{
        api.get('/categories')
            .then(r=>setCats(r.data.data))
            .catch(()=>{})
    },[]);

    const sub=async e=>{
        e.preventDefault();

        try{
            await api.post('/projects',{
                ...f,
                budget:Number(f.budget),
                categoryId:f.categoryId||null
            });

            nav('/client/projects')
        }catch(e){
            setErr(
                e.response?.data?.message ||
                'Could not create project'
            )
        }
    };

    return <>
        <PageHead
            eyebrow="NEW PROJECT"
            title="Post a project"
            text="Give freelancers enough context to submit strong proposals."
        />

        <Panel title="Project details">
            {err&&<div className="error">{err}</div>}

            <form className="formGrid" onSubmit={sub}>
                <Field
                    label="Project title"
                    value={f.title}
                    onChange={v=>setF({...f,title:v})}
                />

                <label>
                    Category
                    <select
                        value={f.categoryId}
                        onChange={e=>setF({
                            ...f,
                            categoryId:e.target.value
                        })}
                    >
                        <option value="">Select category</option>

                        {cats.map(c=>
                            <option key={c.id} value={c.id}>
                                {c.categoryName}
                            </option>
                        )}
                    </select>
                </label>

                <label className="wide">
                    Description
                    <textarea
                        required
                        value={f.description}
                        onChange={e=>setF({
                            ...f,
                            description:e.target.value
                        })}
                    />
                </label>

                <Field
                    label="Required skills"
                    value={f.requiredSkills}
                    onChange={v=>setF({
                        ...f,
                        requiredSkills:v
                    })}
                    placeholder="React, Java, MySQL"
                />

                <Field
                    label="Budget (₹)"
                    value={f.budget}
                    onChange={v=>setF({
                        ...f,
                        budget:v
                    })}
                    type="number"
                />

                <Field
                    label="Deadline"
                    value={f.deadline}
                    onChange={v=>setF({
                        ...f,
                        deadline:v
                    })}
                    type="date"
                />

                <button className="btn">
                    Publish project
                </button>
            </form>
        </Panel>
    </>
}

function ProjectDetails({role}){

    const pathname = useLocation().pathname;
    const id = pathname.match(/(\d+)$/)?.[1] || null;

    const [p,setP] = useState(null);
    const [props,setProps] = useState([]);
    const [myProposal,setMyProposal] = useState(null);
    const [files,setFiles] = useState([]);

    const [selectedFreelancer,setSelectedFreelancer] = useState(null);
    const [profileLoading,setProfileLoading] = useState(false);

    const [form,setForm] = useState({
        proposalDescription:'',
        bidAmount:'',
        deliveryDays:''
    });

    const [workFile,setWorkFile] = useState(null);
    const [workDescription,setWorkDescription] = useState('');
    const [uploading,setUploading] = useState(false);

    // =========================
    // REVIEW STATES
    // =========================

const [reviewRating,setReviewRating] = useState('');
const [reviewComment,setReviewComment] = useState('');
const [reviewSubmitting,setReviewSubmitting] = useState(false);
const [existingReview,setExistingReview] = useState(null);

    // =========================
    // LOAD DATA
    // =========================

    useEffect(()=>{
        if(id){

            // Check existing review
            if(role === 'CLIENT'){
                api.get('/reviews')
                    .then(r => {
                        const list = r.data.data || [];

                        const review = list.find(
                            x => String(x.projectId) === String(id)
                        );

                        setExistingReview(review || null);
                    })
                    .catch(() => setExistingReview(null));
            }

            // Load project
            api.get('/projects/'+id)
                .then(r=>setP(r.data.data))
                .catch(err=>console.error(err));


            // Load submitted files
            api.get('/files/'+id)
                .then(r=>setFiles(r.data.data || []))
                .catch(()=>setFiles([]));


            // Load project proposals
            api.get('/projects/'+id+'/proposals')
                .then(r=>setProps(r.data.data || []))
                .catch(()=>{});


            // Load freelancer own proposal
            if(role === 'FREELANCER'){

                api.get('/proposals/my')
                    .then(r=>{

                        const list =
                            r.data.data || [];

                        const mine =
                            list.find(
                                x =>
                                    String(x.projectId) ===
                                    String(id)
                            );

                        setMyProposal(
                            mine || null
                        );
                    })
                    .catch(err=>{
                        console.error(
                            'Could not load my proposal:',
                            err
                        );
                    });
            }
        }

    },[id,role]);


    if(!p)
        return (
            <div className="empty">
                Loading project…
            </div>
        );


    // =========================
    // SUBMIT PROPOSAL
    // =========================

    const submit = async e => {

        e.preventDefault();

        try{

            if(!id){
                alert('Project not found');
                return;
            }

            const response =
                await api.post('/proposals',{
                    projectId:Number(id),

                    proposalDescription:
                        form.proposalDescription.trim(),

                    bidAmount:
                        Number(form.bidAmount),

                    deliveryDays:
                        Number(form.deliveryDays)
                });


            setForm({
                proposalDescription:'',
                bidAmount:'',
                deliveryDays:''
            });


            alert(
                response.data?.message ||
                'Proposal submitted successfully'
            );


            // Refresh proposals
            const updated =
                await api.get(
                    '/projects/'+id+'/proposals'
                );

            setProps(
                updated.data.data || []
            );


            // Reload own proposal
            const mine =
                await api.get('/proposals/my');

            const myList =
                mine.data.data || [];

            setMyProposal(
                myList.find(
                    x =>
                        String(x.projectId) ===
                        String(id)
                ) || null
            );


        }catch(e){

            console.error(
                'Proposal submission failed:',
                e
            );

            const message =
                e.response?.data?.message ||
                e.response?.data?.error ||
                (
                    e.response?.status === 403
                        ? 'You are not authorized to submit this proposal.'
                        : e.response?.status === 401
                            ? 'Your login session has expired. Please login again.'
                            : 'Could not submit proposal. Please try again.'
                );

            alert(message);
        }
    };


    // =========================
    // VIEW FREELANCER PROFILE
    // =========================

    const viewFreelancer = async freelancerId => {
        try{
            setProfileLoading(true);

            const response =
                await api.get('/freelancers/' + freelancerId);

            setSelectedFreelancer(
                response.data.data || null
            );
        }catch(err){
            console.error(err);

            alert(
                err.response?.data?.message ||
                'Could not load freelancer profile.'
            );
        }finally{
            setProfileLoading(false);
        }
    };


    // =========================
    // ACCEPT PROPOSAL
    // =========================

    const accept = async x => {

        try{

            await api.put(
                '/proposals/' + x.id + '/accept'
            );


            setProps(
                props.map(y => ({
                    ...y,

                    status:
                        y.id === x.id
                            ? 'ACCEPTED'
                            : 'REJECTED'
                }))
            );


            alert(
                'Freelancer selected successfully!'
            );


            window.location.reload();


        }catch(err){

            console.error(err);

            alert(
                'Could not accept proposal.'
            );
        }
    };


    // =========================
    // UPLOAD WORK
    // =========================

    const uploadWork = async e => {

        e.preventDefault();

        if(!workFile){
            alert('Please select a file.');
            return;
        }


        try{

            setUploading(true);

            const data = new FormData();

            data.append(
                'file',
                workFile
            );

            data.append(
                'description',
                workDescription
            );


            await api.post(
                '/files/upload/' + id,
                data,
                {
                    headers:{
                        'Content-Type':
                            'multipart/form-data'
                    }
                }
            );


            alert(
                'Work submitted successfully!'
            );


            setWorkFile(null);
            setWorkDescription('');


            window.location.reload();


        }catch(err){

            console.error(
                'Work upload failed:',
                err
            );

            alert(
                err.response?.data?.message ||
                'Could not submit work.'
            );


        }finally{

            setUploading(false);

        }
    };


    // =========================
    // DOWNLOAD WORK
    // =========================

    const downloadFile = async file => {

        try{

            const response =
                await api.get(
                    '/files/download/' + file.id,
                    {
                        responseType:'blob'
                    }
                );


            const url =
                window.URL.createObjectURL(
                    new Blob([response.data])
                );


            const link =
                document.createElement('a');

            link.href = url;
            link.download = file.fileName;


            document.body.appendChild(link);

            link.click();

            link.remove();


            window.URL.revokeObjectURL(url);


        }catch(err){

            console.error(
                'Download failed:',
                err
            );

            alert(
                'Could not download file.'
            );
        }
    };


    // =========================
    // SUBMIT REVIEW
    // =========================

    const submitReview = async e => {

        e.preventDefault();


        if(!reviewRating){
            alert('Please select a rating.');
            return;
        }


        try{

            setReviewSubmitting(true);


            await api.post(
                '/reviews',
                {
                    projectId:Number(id),
                    rating:Number(reviewRating),
                    comment:reviewComment.trim()
                }
            );


            alert(
                'Review submitted successfully!'
            );
            setExistingReview({
                projectId: Number(id),
                rating: Number(reviewRating),
                comment: reviewComment
            });


            setReviewRating('');
            setReviewComment('');


        }catch(err){

            console.error(
                'Review submission failed:',
                err
            );


            alert(
                err.response?.data?.message ||
                'Could not submit review.'
            );


        }finally{

            setReviewSubmitting(false);

        }
    };


    // =========================
    // CHECK ACCEPTED
    // =========================

    const isAccepted =
        role === 'FREELANCER' &&
        myProposal?.status === 'ACCEPTED';


    return <>

        {selectedFreelancer && (
            <div
                style={{
                    position:'fixed',
                    inset:0,
                    background:'rgba(15,23,42,.55)',
                    display:'flex',
                    alignItems:'center',
                    justifyContent:'center',
                    zIndex:9999,
                    padding:'20px'
                }}
                onClick={() => setSelectedFreelancer(null)}
            >
                <div
                    style={{
                        width:'min(760px,100%)',
                        maxHeight:'90vh',
                        overflowY:'auto',
                        background:'#fff',
                        borderRadius:'18px',
                        padding:'24px',
                        boxShadow:'0 20px 60px rgba(0,0,0,.25)'
                    }}
                    onClick={e => e.stopPropagation()}
                >
                    <div style={{
                        display:'flex',
                        justifyContent:'space-between',
                        alignItems:'flex-start'
                    }}>
                        <div>
                            <small style={{color:'#64748b'}}>
                                FREELANCER PROFILE
                            </small>

                            <h2 style={{margin:'6px 0'}}>
                                {selectedFreelancer.name}
                            </h2>

                            <div>
                                ⭐ {Number(
                                    selectedFreelancer.rating || 0
                                ).toFixed(1)}
                                {' · '}
                                {selectedFreelancer.experienceYears || 0}
                                {' '}years experience
                            </div>
                        </div>

                        <button
                            type="button"
                            className="ghost small"
                            onClick={() => setSelectedFreelancer(null)}
                        >
                            Close
                        </button>
                    </div>

                    <div style={{
                        marginTop:'20px',
                        display:'grid',
                        gap:'16px'
                    }}>
                        <div>
                            <b>Skills</b>
                            <p>
                                {selectedFreelancer.skills || 'Not specified'}
                            </p>
                        </div>

                        <div>
                            <b>Bio</b>
                            <p>
                                {selectedFreelancer.bio || 'No bio added.'}
                            </p>
                        </div>

                        <div>
                            <b>
                                Completed Projects
                                {' '}
                                ({selectedFreelancer.completedProjectsCount || 0})
                            </b>

                            {(selectedFreelancer.completedProjects || []).length ? (
                                <div style={{
                                    marginTop:'10px',
                                    display:'grid',
                                    gap:'10px'
                                }}>
                                    {selectedFreelancer.completedProjects.map(project => (
                                        <div
                                            key={project.id}
                                            style={{
                                                padding:'14px',
                                                border:'1px solid #e7eaf1',
                                                borderRadius:'12px'
                                            }}
                                        >
                                            <b>{project.title}</b>

                                            <div style={{
                                                marginTop:'5px',
                                                color:'#64748b'
                                            }}>
                                                ₹{project.budget}
                                                {' · '}
                                                COMPLETED
                                            </div>

                                            <p style={{marginBottom:0}}>
                                                {project.description || 'No description.'}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div
                                    className="empty"
                                    style={{marginTop:'10px'}}
                                >
                                    No completed projects yet.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )}

        {profileLoading && (
            <div style={{
                position:'fixed',
                right:'20px',
                bottom:'20px',
                zIndex:10000,
                background:'#101936',
                color:'#fff',
                padding:'10px 14px',
                borderRadius:'10px'
            }}>
                Loading freelancer profile…
            </div>
        )}

        <PageHead
            eyebrow={p.categoryName}
            title={p.title}
            text={p.description}
        />


        <div className="detailGrid">


            {/* =========================
                PROJECT OVERVIEW
            ========================= */}

            <Panel title="Project overview">

                <div className="detailRows">

                    <span>
                        Budget
                        <b>₹{p.budget}</b>
                    </span>


                    <span>
                        Deadline
                        <b>{p.deadline}</b>
                    </span>


                    <span>
                        Status
                        <b>{p.status}</b>
                    </span>


                    <span>
                        Client
                        <b>{p.clientName}</b>
                    </span>

                </div>


                <p>

                    <b>Required skills</b>

                    <br/>

                    {p.requiredSkills ||
                        'Not specified'}

                </p>

            </Panel>


            {/* =========================
                FREELANCER SECTION
            ========================= */}

            {role === 'FREELANCER' && (

                isAccepted ? (

                    <Panel title="Project assigned to you">

                        <div className="empty">

                            <h3>
                                🎉 Project assigned successfully!
                            </h3>

                            <p>
                                Your proposal has been
                                accepted by the client.
                            </p>

                            <p>
                                You can now start working
                                on this project and submit
                                your completed work.
                            </p>

                        </div>


                        <form
                            onSubmit={uploadWork}
                        >

                            <label>

                                Upload your work


                                {!workFile ? (

                                    <input
                                        type="file"
                                        onChange={e => {

                                            const file =
                                                e.target.files[0];

                                            if(file){
                                                setWorkFile(file);
                                            }

                                        }}
                                    />

                                ) : (

                                    <div className="selectedFile">

                                        <span>
                                            {workFile.name}
                                        </span>


                                        <button
                                            type="button"
                                            className="fileRemove"
                                            onClick={() =>
                                                setWorkFile(null)
                                            }
                                        >
                                            ×
                                        </button>

                                    </div>

                                )}

                            </label>


                            <label>

                                Work description


                                <textarea
                                    value={
                                        workDescription
                                    }
                                    onChange={e =>
                                        setWorkDescription(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Describe the work you completed..."
                                />

                            </label>


                            <button
                                className="btn full"
                                disabled={uploading}
                            >

                                {uploading
                                    ? 'Uploading...'
                                    : 'Submit Work'
                                }

                            </button>

                        </form>

                    </Panel>

                ) : (

                    <Panel title="Submit a proposal">

                        <form onSubmit={submit}>

                            <label>

                                Proposal


                                <textarea
                                    required
                                    value={
                                        form.proposalDescription
                                    }
                                    onChange={e =>
                                        setForm({
                                            ...form,
                                            proposalDescription:
                                                e.target.value
                                        })
                                    }
                                />

                            </label>


                            <Field
                                label="Bid amount"
                                value={form.bidAmount}
                                onChange={v =>
                                    setForm({
                                        ...form,
                                        bidAmount:v
                                    })
                                }
                                type="number"
                            />


                            <Field
                                label="Delivery days"
                                value={form.deliveryDays}
                                onChange={v =>
                                    setForm({
                                        ...form,
                                        deliveryDays:v
                                    })
                                }
                                type="number"
                            />


                            <button
                                className="btn full"
                            >
                                Send proposal
                            </button>

                        </form>

                    </Panel>

                )
            )}


            {/* =========================
                CLIENT - FREELANCER PROPOSALS
            ========================= */}

            {role === 'CLIENT' && p.status !== 'COMPLETED' && (
                <Panel title="Freelancer proposals">

                    {!props.length ? (
                        <div className="empty">
                            No proposals received yet.
                        </div>
                    ) : (
                        props.map(x => (
                            <div className="proposal" key={x.id}>

                                <div>
                                    <b>{x.freelancerName}</b>

                                    <p>
                                        ⭐ {Number(x.rating || 0).toFixed(1)}
                                        {' · '}
                                        {x.skills || 'Skills not specified'}
                                    </p>

                                    <p>{x.proposalDescription}</p>

                                    <span>
                                        ₹{x.bidAmount}
                                        {' · '}
                                        {x.deliveryDays} days
                                    </span>
                                </div>

                                <div style={{
                                    display:'flex',
                                    gap:'8px',
                                    flexWrap:'wrap',
                                    alignItems:'center'
                                }}>
                                    <span className="badge">
                                        {x.status}
                                    </span>

                                    <button
                                        type="button"
                                        className="ghost small"
                                        onClick={() =>
                                            viewFreelancer(x.freelancerId)
                                        }
                                    >
                                        View Profile
                                    </button>

                                    {x.status === 'PENDING' && (
                                        <button
                                            type="button"
                                            className="btn"
                                            onClick={() => accept(x)}
                                        >
                                            Accept
                                        </button>
                                    )}
                                </div>

                            </div>
                        ))
                    )}

                </Panel>
            )}

            {/* =========================
                CLIENT - SUBMITTED WORK
            ========================= */}

            {role === 'CLIENT' &&
             p.status === 'SUBMITTED' && (

                <Panel title="Submitted Work">

                    {files.map(f => (

                        <div
                            className="proposal"
                            key={f.id}
                        >

                            <div>

                                <button
                                    type="button"
                                    className="btn"
                                    onClick={() =>
                                        downloadFile(f)
                                    }
                                >
                                    Download
                                </button>


                                <p>
                                    {f.description}
                                </p>


                                <span>
                                    Submitted by {f.uploadedBy}
                                </span>

                            </div>

                        </div>

                    ))}


                    {!files.length && (

                        <div className="empty">
                            No submitted files yet.
                        </div>

                    )}

                </Panel>

            )}


            {/* =========================
                CLIENT - REVIEW
            ========================= */}

            {role === 'CLIENT' && p.status === 'SUBMITTED' && (

    existingReview ? (

        <Panel title="Review Submitted">

            <div className="empty">

                <h3>
                    ⭐ Review already submitted
                </h3>

                <p>
                    Rating: {'★'.repeat(existingReview.rating)}
                    {'☆'.repeat(5 - existingReview.rating)}
                </p>

                <p>
                    {existingReview.comment}
                </p>

            </div>

        </Panel>

    ) : (

        <Panel title="Give a Review">

            <form onSubmit={submitReview}>

                <label>
                    Rating

                    <select
                        value={reviewRating}
                        onChange={e =>
                            setReviewRating(e.target.value)
                        }
                        required
                    >
                        <option value="">
                            Select rating
                        </option>

                        <option value="5">
                            ★★★★★ 5
                        </option>

                        <option value="4">
                            ★★★★☆ 4
                        </option>

                        <option value="3">
                            ★★★☆☆ 3
                        </option>

                        <option value="2">
                            ★★☆☆☆ 2
                        </option>

                        <option value="1">
                            ★☆☆☆☆ 1
                        </option>
                    </select>
                </label>

                <label>
                    Comment

                    <textarea
                        value={reviewComment}
                        onChange={e =>
                            setReviewComment(e.target.value)
                        }
                        placeholder="Write your review..."
                        required
                    />
                </label>

                <button
                    className="btn full"
                    disabled={reviewSubmitting}
                >
                    {reviewSubmitting
                        ? 'Submitting...'
                        : 'Submit Review'
                    }
                </button>

            </form>

        </Panel>

    )
)}
        </div>

    </>;
}

function FreelancerReviews(){
    const [reviews,setReviews]=useState([]);
    const [loading,setLoading]=useState(true);

    useEffect(()=>{
        api.get('/reviews')
            .then(r=>{
                setReviews(r.data.data || []);
            })
            .catch(err=>{
                console.error('Failed to load reviews:',err);
                setReviews([]);
            })
            .finally(()=>{
                setLoading(false);
            });
    },[]);

    return <>
        <PageHead
            eyebrow="REVIEWS"
            title="Client Reviews"
            text="See the feedback clients have given for your completed work."
        />

        <Panel title="Reviews received">
            {loading ? (
                <div className="empty">
                    Loading reviews...
                </div>
            ) : reviews.length === 0 ? (
                <div className="empty">
                    <Star size={32} style={{marginBottom:'10px'}} />
                    <h3>No reviews yet</h3>
                    <p>
                        Client reviews will appear here after they submit feedback.
                    </p>
                </div>
            ) : (
                <div>
                    {reviews.map(review=>{
                        const rating=Math.max(0,Math.min(5,Number(review.rating)||0));
                        const projectTitle =
                            review.projectTitle ||
                            review.projectName ||
                            `Project #${review.projectId}`;
                        const clientName =
                            review.clientName ||
                            review.client ||
                            review.reviewerName ||
                            'Client';
                        const comment =
                            review.comment ||
                            'No comment provided.';

                        return (
                            <div
                                className="proposal"
                                key={review.id || `${review.projectId}-${review.rating}-${review.comment}`}
                                style={{marginBottom:'14px'}}
                            >
                                <div style={{width:'100%'}}>
                                    <div
                                        style={{
                                            display:'flex',
                                            justifyContent:'space-between',
                                            alignItems:'center',
                                            gap:'15px',
                                            marginBottom:'8px',
                                            flexWrap:'wrap'
                                        }}
                                    >
                                        <b>{projectTitle}</b>

                                        <span
                                            style={{
                                                color:'#f59e0b',
                                                fontSize:'18px',
                                                fontWeight:700
                                            }}
                                        >
                                            {'★'.repeat(rating)}
                                            {'☆'.repeat(5-rating)}
                                        </span>
                                    </div>

                                    <p>{comment}</p>

                                    <span>
                                        Reviewed by {clientName}
                                    </span>

                                    {review.createdAt && (
                                        <span
                                            style={{
                                                display:'block',
                                                marginTop:'5px',
                                                fontSize:'12px',
                                                color:'#64748b'
                                            }}
                                        >
                                            {review.createdAt}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </Panel>
    </>;
}

function Proposals(){
    const [p,setP]=useState([]);

    useEffect(()=>{
        api.get('/proposals/my')
            .then(r=>setP(r.data.data))
            .catch(()=>{})
    },[]);

    return <>
        <PageHead
            eyebrow="MY PROPOSALS"
            title="Track your applications"
            text="See which opportunities are pending, accepted or rejected."
        />

        <Panel title="All proposals">
            {p.map(x=>
                <div className="proposal" key={x.id}>
                    <div>
                        <b>{x.projectTitle}</b>
                        <p>{x.proposalDescription}</p>
                    </div>

                    <div>
                        <span className="badge">{x.status}</span>
                        <b>₹{x.bidAmount}</b>
                    </div>
                </div>
            )}

            {!p.length&&
                <div className="empty">
                    No proposals yet.
                </div>
            }
        </Panel>
    </>
}

function Active(){
    const [projects,setProjects] = useState([]);
    const [loading,setLoading] = useState(true);

    useEffect(() => {
        api.get('/projects')
            .then(r => {
                const all = r.data.data || [];

                // Only IN_PROGRESS projects
                const active = all.filter(
                    p => p.status === 'IN_PROGRESS'
                );

                setProjects(active);
            })
            .catch(err => {
                console.error('Failed to load active projects:', err);
                setProjects([]);
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    return <>
        <PageHead
            eyebrow="ACTIVE PROJECTS"
            title="Work in progress"
            text="Projects assigned to you will appear here."
        />

        <Panel title="Active projects">

            {loading ? (
                <div className="empty">
                    Loading active projects...
                </div>
            ) : projects.length === 0 ? (
                <div className="empty">
                    No active projects yet.
                </div>
            ) : (
                <div className="grid">
                    {projects.map(p => (
                        <Link
                            key={p.id}
                            className="project"
                            to={`/freelancer/projects/${p.id}`}
                        >
                            <div className="projectTop">
                                <span className="badge">
                                    {p.status}
                                </span>

                                <b>₹{p.budget}</b>
                            </div>

                            <h3>{p.title}</h3>

                            <p>{p.description}</p>

                            <div className="projectMeta">
                                <span>
                                    {p.categoryName}
                                </span>

                                <span>
                                    Due {p.deadline}
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}

        </Panel>
    </>
}

function Payments(){

    const [p,setP] = useState([]);
    const [loading,setLoading] = useState(true);
    const [error,setError] = useState('');

    const {user} = useAuth();
    const role = user?.role;

    const loadPayments = async () => {

        try{

            setLoading(true);
            setError('');

            const response = await api.get('/payments');

            const list = response?.data?.data;

            if(Array.isArray(list)){
                setP(list);
            }else{
                setP([]);
            }

        }catch(err){

            console.error(
                'Payments API error:',
                err
            );

            setP([]);

            setError(
                err.response?.data?.message ||
                'Could not load payment history.'
            );

        }finally{
            setLoading(false);
        }
    };

    useEffect(()=>{
        loadPayments();
    },[]);

    const isAdmin = role === 'ADMIN';
    const isClient = role === 'CLIENT';
    const isFreelancer = role === 'FREELANCER';

    const paymentGridColumns = isAdmin
        ? '2fr 1fr 1fr 1fr 1fr 1.6fr'
        : '2fr 1fr 1.5fr 1fr 1.6fr';

    const paymentGridStyle = {
        display:'grid',
        gridTemplateColumns: paymentGridColumns,
        alignItems:'center',
        columnGap:'18px',
        minWidth: isAdmin ? '900px' : '720px'
    };

    return <>

        <PageHead
            eyebrow={isFreelancer ? "EARNINGS" : "PAYMENTS"}
            title={isFreelancer ? "Earnings" : "Transactions"}
            text={
                isAdmin
                    ? "View all payments between clients and freelancers."
                    : isClient
                        ? "Track the payments you have made to freelancers."
                        : "Track payments received from clients."
            }
        />

        <Panel title="Transaction history">

            {loading ? (

                <div className="empty">
                    Loading transactions...
                </div>

            ) : error ? (

                <div className="empty">
                    {error}
                </div>

            ) : p.length === 0 ? (

                <div className="empty">
                    No transactions yet.
                </div>

            ) : (

                <div
                    className="table"
                    style={{
                        overflowX:'auto',
                        width:'100%'
                    }}
                >

                    <div
                        className="tr th"
                        style={paymentGridStyle}
                    >

                        <span>Project</span>

                        <span>Amount</span>

                        {isClient && (
                            <span>Paid To</span>
                        )}

                        {isFreelancer && (
                            <span>Received From</span>
                        )}

                        {isAdmin && (
                            <>
                                <span>Client</span>
                                <span>Freelancer</span>
                            </>
                        )}

                        <span>Status</span>

                        <span>Transaction</span>

                    </div>

                    {p.map(x => (

                        <div
                            className="tr"
                            key={x.id}
                            style={paymentGridStyle}
                        >

                            <span>
                                {x.projectTitle}
                            </span>

                            <span>
                                ₹{Number(
                                    x.amount || 0
                                ).toLocaleString('en-IN')}
                            </span>

                            {isClient && (
                                <span>
                                    {x.freelancer || '—'}
                                </span>
                            )}

                            {isFreelancer && (
                                <span>
                                    {x.client || '—'}
                                </span>
                            )}

                            {isAdmin && (
                                <>
                                    <span>
                                        {x.client || '—'}
                                    </span>

                                    <span>
                                        {x.freelancer || '—'}
                                    </span>
                                </>
                            )}

                            <span>
                                <span className="badge">
                                    {x.status}
                                </span>
                            </span>

                            <span>
                                {x.transactionId || '—'}
                            </span>

                        </div>

                    ))}

                </div>

            )}

        </Panel>

    </>
}

function UsersPage(){
    const [users,setUsers]=useState([]);
    const [search,setSearch]=useState('');
    const [roleFilter,setRoleFilter]=useState('ALL');
    const [loading,setLoading]=useState(true);

    const load=()=>{
        setLoading(true);
        api.get('/admin/users')
            .then(r=>setUsers(r.data.data || []))
            .catch(err=>{
                console.error('Failed to load users',err);
                setUsers([]);
            })
            .finally(()=>setLoading(false));
    };

    useEffect(()=>{ load(); },[]);

    const filteredUsers=users
        .filter(u=>u.role==='CLIENT'||u.role==='FREELANCER')
        .filter(u=>roleFilter==='ALL'||u.role===roleFilter)
        .filter(u=>{
            const q=search.trim().toLowerCase();
            if(!q) return true;
            return (u.name||'').toLowerCase().includes(q) ||
                   (u.email||'').toLowerCase().includes(q);
        });

    const filterLabel =
        roleFilter==='CLIENT' ? 'Clients' :
        roleFilter==='FREELANCER' ? 'Freelancers' : 'All users';

    return <>
        <PageHead
            eyebrow="USER MANAGEMENT"
            title="Users"
            text="Search and manage clients and freelancers."
        />

        <Panel title={filterLabel}>
            <div style={{
                display:'flex',
                alignItems:'center',
                justifyContent:'space-between',
                gap:'16px',
                flexWrap:'wrap',
                marginBottom:'24px'
            }}>
                <div className="search" style={{
                    flex:'1 1 360px',
                    maxWidth:'520px',
                    height:'52px'
                }}>
                    <Search size={19}/>
                    <input
                        value={search}
                        onChange={e=>setSearch(e.target.value)}
                        placeholder="Search name or email..."
                    />
                </div>

                <div style={{
                    display:'flex',
                    alignItems:'center',
                    gap:'8px',
                    padding:'4px',
                    border:'1px solid #e5e7eb',
                    borderRadius:'12px',
                    background:'#f8fafc'
                }}>
                    {[
                        ['ALL','All'],
                        ['CLIENT','Clients'],
                        ['FREELANCER','Freelancers']
                    ].map(([value,label])=>(
                        <button
                            key={value}
                            type="button"
                            onClick={()=>setRoleFilter(value)}
                            style={{
                                border:'none',
                                borderRadius:'9px',
                                padding:'10px 16px',
                                fontWeight:600,
                                fontSize:'14px',
                                cursor:'pointer',
                                background:roleFilter===value ? '#4f46e5' : 'transparent',
                                color:roleFilter===value ? '#fff' : '#111827',
                                boxShadow:roleFilter===value ? '0 5px 14px rgba(79,70,229,.18)' : 'none'
                            }}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="empty">Loading users...</div>
            ) : filteredUsers.length===0 ? (
                <div style={{
                    border:'1px dashed #d7dce5',
                    borderRadius:'14px',
                    padding:'42px 20px',
                    textAlign:'center',
                    color:'#64748b',
                    background:'#fafbff'
                }}>
                    <div style={{
                        fontSize:'17px',
                        fontWeight:700,
                        color:'#111827',
                        marginBottom:'6px'
                    }}>
                        No {roleFilter==='CLIENT' ? 'clients' :
                            roleFilter==='FREELANCER' ? 'freelancers' : 'users'} found
                    </div>
                    <div>
                        {search.trim()
                            ? `No results for "${search}".`
                            : 'There are no users in this category yet.'}
                    </div>
                </div>
            ) : (
                <div style={{
                    display:'grid',
                    gridTemplateColumns:'1fr',
                    gap:'14px',
                    width:'100%'
                }}>
                    {filteredUsers.map(u=>(
                        <div
                            key={u.id}
                            style={{
                                border:'1px solid #e5e7eb',
                                borderRadius:'16px',
                                padding:'18px',
                                background:'#fff',
                                width:'100%',
                                boxSizing:'border-box',
                                minHeight:'118px',
                                boxShadow:'0 4px 14px rgba(15,23,42,.04)'
                            }}
                        >
                            <div style={{
                                display:'flex',
                                justifyContent:'space-between',
                                alignItems:'flex-start',
                                gap:'12px',
                                marginBottom:'18px'
                            }}>
                                <div style={{
                                    display:'flex',
                                    alignItems:'center',
                                    gap:'12px',
                                    minWidth:0
                                }}>
                                    <div style={{
                                        width:'46px',
                                        height:'46px',
                                        borderRadius:'50%',
                                        display:'grid',
                                        placeItems:'center',
                                        background:'#ede9fe',
                                        color:'#4f46e5',
                                        fontWeight:700,
                                        fontSize:'18px',
                                        flexShrink:0
                                    }}>
                                        {(u.name||'U').charAt(0).toUpperCase()}
                                    </div>

                                    <div style={{minWidth:0}}>
                                        <div style={{
                                            fontWeight:700,
                                            fontSize:'16px',
                                            color:'#111827',
                                            whiteSpace:'nowrap',
                                            overflow:'hidden',
                                            textOverflow:'ellipsis'
                                        }}>
                                            {u.name}
                                        </div>
                                        <div style={{
                                            marginTop:'4px',
                                            color:'#64748b',
                                            fontSize:'13px',
                                            wordBreak:'break-word'
                                        }}>
                                            {u.email}
                                        </div>
                                    </div>
                                </div>

                                <span className="badge">
                                    {u.role}
                                </span>
                            </div>

                            <div style={{
                                borderTop:'1px solid #eef0f4',
                                paddingTop:'13px',
                                display:'flex',
                                justifyContent:'space-between',
                                alignItems:'center'
                            }}>
                                <span style={{
                                    fontSize:'13px',
                                    color:'#64748b'
                                }}>
                                    Account status
                                </span>
                                <span style={{
                                    fontSize:'13px',
                                    fontWeight:700,
                                    color:u.status==='BLOCKED' ? '#dc2626' : '#059669'
                                }}>
                                    {u.status}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Panel>
    </>;
}

function Freelancers(){
    const [f,setF]=useState([]);
    const [search,setSearch]=useState('');
    const [filter,setFilter]=useState('ALL');
    const [loading,setLoading]=useState(true);

    const load=()=>{
        setLoading(true);
        api.get('/freelancers')
            .then(r=>setF(r.data.data || []))
            .catch(err=>{
                console.error('Failed to load freelancers',err);
                setF([]);
            })
            .finally(()=>setLoading(false));
    };

    useEffect(()=>{ load(); },[]);

    const act = async (x) => {
    console.log("APPROVE CLICKED:", x);

    try {
        const action =
            x.approvalStatus === 'APPROVED'
                ? 'reject'
                : 'approve';

        console.log("ACTION:", action);
        console.log("ID:", x.id);

        const response = await api.put(
            `/admin/freelancers/${x.id}/${action}`
        );

        console.log("API RESPONSE:", response.data);

        load();
    } catch (err) {
    console.error("APPROVAL ERROR:", err);
    load();
}
};

    const shown=f
        .filter(x=>{
            if(filter==='ALL') return true;
            return x.approvalStatus===filter;
        })
        .filter(x=>{
            const q=search.trim().toLowerCase();
            if(!q) return true;
            return (
                (x.name||'').toLowerCase().includes(q) ||
                (x.email||'').toLowerCase().includes(q) ||
                (x.skills||'').toLowerCase().includes(q)
            );
        });

    return <>
        <PageHead
            eyebrow="TALENT"
            title="Freelancers"
            text="Review and approve freelancer profiles."
        />

        <Panel title="Freelancer profiles">
            <div style={{
                display:'flex',
                alignItems:'center',
                justifyContent:'space-between',
                gap:'16px',
                flexWrap:'wrap',
                marginBottom:'24px'
            }}>
                <div className="search" style={{
                    flex:'1 1 360px',
                    maxWidth:'520px',
                    height:'52px'
                }}>
                    <Search size={19}/>
                    <input
                        value={search}
                        onChange={e=>setSearch(e.target.value)}
                        placeholder="Search name, email or skills..."
                    />
                </div>

                <div style={{
                    display:'flex',
                    alignItems:'center',
                    gap:'6px',
                    padding:'4px',
                    border:'1px solid #e5e7eb',
                    borderRadius:'12px',
                    background:'#f8fafc'
                }}>
                    {[
                        ['ALL','All'],
                        ['PENDING','Pending'],
                        ['APPROVED','Approved'],
                        ['REJECTED','Rejected']
                    ].map(([value,label])=>(
                        <button
                            key={value}
                            type="button"
                            onClick={()=>setFilter(value)}
                            style={{
                                border:'none',
                                borderRadius:'9px',
                                padding:'10px 14px',
                                fontWeight:600,
                                fontSize:'13px',
                                cursor:'pointer',
                                background:filter===value?'#4f46e5':'transparent',
                                color:filter===value?'#fff':'#111827'
                            }}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="empty">Loading freelancers...</div>
            ) : shown.length===0 ? (
                <div style={{
                    border:'1px dashed #d7dce5',
                    borderRadius:'14px',
                    padding:'42px 20px',
                    textAlign:'center',
                    color:'#64748b',
                    background:'#fafbff'
                }}>
                    <div style={{
                        fontSize:'17px',
                        fontWeight:700,
                        color:'#111827',
                        marginBottom:'6px'
                    }}>
                        No freelancers found
                    </div>
                    <div>
                        {search.trim()
                            ? `No results for "${search}".`
                            : 'There are no freelancer profiles in this category yet.'}
                    </div>
                </div>
            ) : (
                <div style={{
                    display:'flex',
                    flexDirection:'column',
                    gap:'14px'
                }}>
                    {shown.map(x=>(
                        <div
                            key={x.id}
                            style={{
                                border:'1px solid #e5e7eb',
                                borderRadius:'16px',
                                padding:'20px',
                                background:'#fff',
                                boxShadow:'0 4px 14px rgba(15,23,42,.04)'
                            }}
                        >
                            <div style={{
                                display:'flex',
                                justifyContent:'space-between',
                                alignItems:'flex-start',
                                gap:'16px',
                                flexWrap:'wrap'
                            }}>
                                <div style={{
                                    display:'flex',
                                    alignItems:'center',
                                    gap:'14px',
                                    minWidth:0
                                }}>
                                    <div style={{
                                        width:'50px',
                                        height:'50px',
                                        borderRadius:'50%',
                                        display:'grid',
                                        placeItems:'center',
                                        background:'#ede9fe',
                                        color:'#4f46e5',
                                        fontWeight:700,
                                        fontSize:'19px',
                                        flexShrink:0
                                    }}>
                                        {(x.name||'F').charAt(0).toUpperCase()}
                                    </div>

                                    <div style={{minWidth:0}}>
                                        <div style={{
                                            fontWeight:700,
                                            fontSize:'17px',
                                            color:'#111827'
                                        }}>
                                            {x.name}
                                        </div>
                                        <div style={{
                                            marginTop:'4px',
                                            color:'#64748b',
                                            fontSize:'13px',
                                            wordBreak:'break-word'
                                        }}>
                                            {x.email}
                                        </div>
                                    </div>
                                </div>

                                <span className="badge">
                                    {x.approvalStatus}
                                </span>
                            </div>

                            <div style={{
                                marginTop:'16px',
                                paddingTop:'15px',
                                borderTop:'1px solid #eef0f4'
                            }}>
                                <div style={{
                                    fontSize:'13px',
                                    color:'#64748b',
                                    marginBottom:'6px'
                                }}>
                                    Skills
                                </div>
                                <div style={{
                                    fontWeight:600,
                                    color:'#334155'
                                }}>
                                    {x.skills || 'No skills provided.'}
                                </div>

                                <div style={{
                                    display:'flex',
                                    alignItems:'center',
                                    justifyContent:'space-between',
                                    gap:'12px',
                                    flexWrap:'wrap',
                                    marginTop:'14px'
                                }}>
                                    <div style={{
                                        fontSize:'14px',
                                        color:'#64748b'
                                    }}>
                                        ★ {x.rating?.toFixed?.(1)||x.rating||'0.0'}
                                        <span style={{marginLeft:'16px'}}>
                                            Experience: {x.experienceYears ?? 0} years
                                        </span>
                                    </div>

                                    <button
    className={x.approvalStatus === 'APPROVED'
        ? 'ghost small'
        : 'btn small'}
    onClick={() => {
        console.log("BUTTON CLICKED", x);
        act(x);
    }}
>
    {x.approvalStatus === 'APPROVED'
        ? 'Reject'
        : 'Approve'}
</button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Panel>
    </>;
}

function Complaints({role='ADMIN'}){
    const [c,setC]=useState([]);
    const [projects,setProjects]=useState([]);
    const [subject,setSubject]=useState('');
    const [description,setDescription]=useState('');
    const [projectId,setProjectId]=useState('');
    const [loading,setLoading]=useState(true);
    const [submitting,setSubmitting]=useState(false);
    const [error,setError]=useState('');
    const [success,setSuccess]=useState('');

    const isAdmin = role === 'ADMIN';

    const load=async()=>{
        setLoading(true);
        try{
            const r=await api.get('/complaints');
            setC(r.data.data || []);
            setError('');
        }catch(err){
            console.error('Failed to load complaints:',err);
            setC([]);
            setError(
                err.response?.data?.message ||
                'Could not load complaints.'
            );
        }finally{
            setLoading(false);
        }
    };

    useEffect(()=>{
        load();

        if(!isAdmin){
            api.get('/projects')
                .then(r=>setProjects(r.data.data || []))
                .catch(err=>{
                    console.error('Failed to load projects:',err);
                    setProjects([]);
                });
        }
    },[isAdmin]);

    const submitComplaint=async e=>{
        e.preventDefault();

        const s=subject.trim();
        const d=description.trim();

        if(!s || !d){
            setError('Subject and description are required.');
            return;
        }

        setSubmitting(true);
        setError('');
        setSuccess('');

        try{
            await api.post('/complaints',{
                subject:s,
                description:d,
                projectId:projectId || null
            });

            setSubject('');
            setDescription('');
            setProjectId('');
            setSuccess('Complaint submitted successfully.');
            await load();
        }catch(err){
            console.error('Failed to submit complaint:',err);
            setError(
                err.response?.data?.message ||
                'Could not submit complaint.'
            );
        }finally{
            setSubmitting(false);
        }
    };

    const upd=async x=>{
        try{
            await api.put(
                `/complaints/${x.id}/status`,
                {
                    status:
                        x.status==='OPEN'
                        ?'IN_REVIEW'
                        :'RESOLVED'
                }
            );
            await load();
        }catch(err){
            console.error('Failed to update complaint:',err);
            setError(
                err.response?.data?.message ||
                'Could not update complaint.'
            );
        }
    };

    return <>
        <PageHead
            eyebrow="SUPPORT"
            title="Complaints"
            text={
                isAdmin
                    ?'Resolve platform issues and keep projects moving.'
                    :'Report an issue and get help from Skillora.'
            }
        />

        {!isAdmin && (
            <Panel title="New complaint">
                <form onSubmit={submitComplaint}>
                    <label>
                        Subject
                        <input
                            value={subject}
                            onChange={e=>setSubject(e.target.value)}
                            placeholder="Enter complaint subject"
                            required
                        />
                    </label>

                    <label>
                        Project
                        <select
                            value={projectId}
                            onChange={e=>setProjectId(e.target.value)}
                        >
                            <option value="">
                                General complaint (optional)
                            </option>

                            {projects.map(p=>(
                                <option key={p.id} value={p.id}>
                                    {p.title}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Description
                        <textarea
                            value={description}
                            onChange={e=>setDescription(e.target.value)}
                            placeholder="Describe your issue..."
                            rows={6}
                            required
                        />
                    </label>

                    {error && (
                        <div style={{
                            marginBottom:'12px',
                            padding:'10px 12px',
                            borderRadius:'10px',
                            background:'#fee2e2',
                            color:'#b91c1c'
                        }}>
                            {error}
                        </div>
                    )}

                    {success && (
                        <div style={{
                            marginBottom:'12px',
                            padding:'10px 12px',
                            borderRadius:'10px',
                            background:'#dcfce7',
                            color:'#166534'
                        }}>
                            {success}
                        </div>
                    )}

                    <button
                        className="btn"
                        type="submit"
                        disabled={submitting}
                    >
                        {submitting ? 'Submitting…' : 'Submit Complaint'}
                    </button>
                </form>
            </Panel>
        )}

        {isAdmin && error && (
            <div style={{
                marginBottom:'14px',
                padding:'10px 12px',
                borderRadius:'10px',
                background:'#fee2e2',
                color:'#b91c1c'
            }}>
                {error}
            </div>
        )}

        <Panel title={isAdmin ? 'Cases' : 'My complaints'}>
            {loading ? (
                <div className="empty">Loading complaints…</div>
            ) : c.length ? (
                c.map(x=>(
                    <div className="proposal" key={x.id}>
                        <div>
                            <b>{x.subject}</b>
                            <p>{x.description}</p>

                            {isAdmin && x.user && (
                                <small style={{
                                    display:'block',
                                    color:'#64748b'
                                }}>
                                    Submitted by: {x.user.name || x.user.email}
                                </small>
                            )}
                        </div>

                        <div>
                            <span className="badge">
                                {x.status || 'OPEN'}
                            </span>

                            {isAdmin && x.status !== 'RESOLVED' && (
                                <button
                                    className="ghost small"
                                    onClick={()=>upd(x)}
                                >
                                    Update
                                </button>
                            )}
                        </div>
                    </div>
                ))
            ) : (
                <div className="empty">
                    {isAdmin
                        ? 'No complaints.'
                        : 'You have not submitted any complaints yet.'}
                </div>
            )}
        </Panel>
    </>;
}

/* =========================================================
   ADDED ONLY:
   Messages Page
   ========================================================= */

function Messages(){
    const {user}=useAuth();

    const [messageUsers,setMessageUsers]=useState([]);
    const [receiverId,setReceiverId]=useState('');
    const [message,setMessage]=useState('');
    const [messages,setMessages]=useState([]);
    const [loadingUsers,setLoadingUsers]=useState(true);
    const [loading,setLoading]=useState(false);
    const [sending,setSending]=useState(false);
    const [error,setError]=useState('');

    const selectedUser =
        messageUsers.find(
            u => String(u.id) === String(receiverId)
        );

    useEffect(()=>{

        api.get('/message-users')
            .then(r=>{
                setMessageUsers(
                    r.data.data || []
                );
            })
            .catch(err=>{
                console.error(
                    'Failed to load message users:',
                    err
                );

                setMessageUsers([]);

                setError(
                    err.response?.data?.message ||
                    'Could not load users.'
                );
            })
            .finally(()=>{
                setLoadingUsers(false);
            });

    },[]);

    const loadMessages=async(selectedId=receiverId)=>{

        if(!selectedId){
            setMessages([]);
            return;
        }

        setError('');
        setLoading(true);

        try{

            const r=await api.get(
                '/messages/' + selectedId
            );

            setMessages(
                r.data.data || []
            );

        }catch(err){

            console.error(
                'Failed to load messages:',
                err
            );

            setMessages([]);

            setError(
                err.response?.data?.message ||
                'Could not load messages.'
            );

        }finally{

            setLoading(false);

        }
    };

    const selectUser=e=>{

        const id=e.target.value;

        setReceiverId(id);
        setMessages([]);
        setError('');

        if(id){
            loadMessages(id);
        }
    };

    const sendMessage=async e=>{

        e.preventDefault();

        const text=message.trim();

        if(!receiverId){
            alert(
                'Please select a client or freelancer.'
            );
            return;
        }

        if(!text){
            alert(
                'Please enter a message.'
            );
            return;
        }

        try{

            setSending(true);

            await api.post(
                '/messages',
                {
                    receiverId:Number(receiverId),
                    message:text
                }
            );

            setMessage('');

            await loadMessages(receiverId);

        }catch(err){

            console.error(
                'Message send failed:',
                err
            );

            alert(
                err.response?.data?.message ||
                'Could not send message.'
            );

        }finally{

            setSending(false);

        }
    };

    return <>

        <PageHead
            eyebrow="MESSAGES"
            title="Messages"
            text="Communicate with clients and freelancers."
        />

        <Panel title="Start a conversation">

            <label>
                Send message to

                <select
                    value={receiverId}
                    onChange={selectUser}
                    disabled={loadingUsers}
                >
                    <option value="">
                        {loadingUsers
                            ? 'Loading users...'
                            : 'Select a client or freelancer'}
                    </option>

                    {messageUsers.map(u=>(
                        <option
                            key={u.id}
                            value={u.id}
                        >
                            {u.name} — {u.role}
                        </option>
                    ))}
                </select>
            </label>

            {error && (
                <div
                    className="error"
                    style={{marginBottom:'16px'}}
                >
                    {error}
                </div>
            )}

            {selectedUser && (
                <div
                    style={{
                        padding:'10px 12px',
                        margin:'12px 0',
                        borderRadius:'10px',
                        background:'#f8f7ff',
                        color:'#64748b',
                        fontSize:'13px'
                    }}
                >
                    Chatting with{' '}
                    <b>{selectedUser.name}</b>
                    {' '}({selectedUser.role})
                </div>
            )}

            <div
                style={{
                    minHeight:'280px',
                    maxHeight:'460px',
                    overflowY:'auto',
                    border:'1px solid #e5e7eb',
                    borderRadius:'14px',
                    padding:'16px',
                    background:'#fafbfc',
                    margin:'16px 0'
                }}
            >

                {!receiverId ? (

                    <div className="empty">
                        Select a client or freelancer
                        to start chatting.
                    </div>

                ) : loading ? (

                    <div className="empty">
                        Loading messages...
                    </div>

                ) : !messages.length ? (

                    <div className="empty">
                        No messages in this conversation yet.
                    </div>

                ) : (

                    messages.map(m=>{

                        const mine =
                            Number(m.senderId) ===
                            Number(user?.id);

                        return (
                            <div
                                key={m.id}
                                style={{
                                    display:'flex',
                                    justifyContent:
                                        mine
                                            ? 'flex-end'
                                            : 'flex-start',
                                    marginBottom:'12px'
                                }}
                            >

                                <div
                                    style={{
                                        maxWidth:'75%',
                                        padding:'11px 14px',
                                        borderRadius:'14px',
                                        background:
                                            mine
                                                ? '#4f46e5'
                                                : '#ffffff',
                                        color:
                                            mine
                                                ? '#ffffff'
                                                : '#172033',
                                        border:
                                            mine
                                                ? 'none'
                                                : '1px solid #e5e7eb'
                                    }}
                                >

                                    <div
                                        style={{
                                            fontSize:'11px',
                                            fontWeight:700,
                                            opacity:.75,
                                            marginBottom:'4px'
                                        }}
                                    >
                                        {mine
                                            ? 'You'
                                            : m.senderName}
                                    </div>

                                    <div>
                                        {m.message}
                                    </div>

                                    {m.sentAt && (
                                        <div
                                            style={{
                                                marginTop:'5px',
                                                fontSize:'10px',
                                                opacity:.7
                                            }}
                                        >
                                            {new Date(
                                                m.sentAt
                                            ).toLocaleString()}
                                        </div>
                                    )}

                                </div>

                            </div>
                        );
                    })

                )}

            </div>

            <form onSubmit={sendMessage}>

                <label>
                    Message

                    <textarea
                        value={message}
                        onChange={e=>
                            setMessage(e.target.value)
                        }
                        placeholder={
                            receiverId
                                ? 'Type your message...'
                                : 'Select a user first...'
                        }
                        rows={3}
                        required
                        disabled={!receiverId}
                    />
                </label>

                <button
                    className="btn full"
                    disabled={
                        sending ||
                        !receiverId
                    }
                >
                    {sending
                        ? 'Sending...'
                        : 'Send Message'}
                </button>

            </form>

        </Panel>

    </>;
}


function ProfilePage(){
    const {user}=useAuth();
    const navigate=useNavigate();
    const [profile,setProfile]=useState(user||null);
    const [loading,setLoading]=useState(true);

    const dashboard =
        user?.role==='ADMIN'
            ?'/admin/dashboard'
            :user?.role==='CLIENT'
                ?'/client/dashboard'
                :'/freelancer/dashboard';

    useEffect(()=>{
        api.get('/me')
            .then(r=>{
                const data=r.data?.data || r.data;
                setProfile(data);
            })
            .catch(err=>{
                console.error('Failed to load profile',err);
                setProfile(user||null);
            })
            .finally(()=>{
                setLoading(false);
            });
    },[]);

    return (
        <div style={{
            minHeight:'100vh',
            background:'#f6f8fc',
            padding:'42px 24px'
        }}>
            <div style={{
                maxWidth:'760px',
                margin:'0 auto'
            }}>
                <button
                    type="button"
                    onClick={()=>navigate(dashboard)}
                    style={{
                        border:'1px solid #dbe1ea',
                        background:'#fff',
                        color:'#172033',
                        padding:'10px 16px',
                        borderRadius:'10px',
                        cursor:'pointer',
                        fontWeight:600,
                        marginBottom:'22px'
                    }}
                >
                    ← Back to Dashboard
                </button>

                <div style={{
                    background:'#fff',
                    border:'1px solid #e5e7eb',
                    borderRadius:'18px',
                    padding:'28px',
                    boxShadow:'0 10px 28px rgba(15,23,42,.06)'
                }}>
                    <div style={{
                        display:'flex',
                        alignItems:'center',
                        gap:'16px',
                        marginBottom:'26px'
                    }}>
                        <div className="avatar">
                            {profile?.name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div>
                            <h2 style={{margin:0}}>Profile</h2>
                            <p style={{
                                margin:'5px 0 0',
                                color:'#64748b'
                            }}>
                                Your Skillora account details
                            </p>
                        </div>
                    </div>

                    {loading ? (
                        <div style={{color:'#64748b'}}>
                            Loading profile...
                        </div>
                    ) : (
                        <div style={{
                            display:'grid',
                            gap:'18px'
                        }}>
                            <div>
                                <small style={{color:'#64748b'}}>Full name</small>
                                <div style={{fontWeight:600,marginTop:'4px'}}>
                                    {profile?.name || '-'}
                                </div>
                            </div>

                            <div>
                                <small style={{color:'#64748b'}}>Email</small>
                                <div style={{fontWeight:600,marginTop:'4px'}}>
                                    {profile?.email || '-'}
                                </div>
                            </div>

                            <div>
                                <small style={{color:'#64748b'}}>Phone</small>
                                <div style={{fontWeight:600,marginTop:'4px'}}>
                                    {profile?.phone || '-'}
                                </div>
                            </div>

                            <div>
                                <small style={{color:'#64748b'}}>Role</small>
                                <div style={{fontWeight:600,marginTop:'4px'}}>
                                    {profile?.role || '-'}
                                </div>
                            </div>

                            <div>
                                <small style={{color:'#64748b'}}>Status</small>
                                <div style={{fontWeight:600,marginTop:'4px'}}>
                                    {profile?.status || '-'}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function Notifications(){
    const [notifications,setNotifications]=useState([]);
    const [loading,setLoading]=useState(true);
    const navigate=useNavigate();
    const {user}=useAuth();

    const goBack=()=>{
        navigate(rolePath(user?.role));
    };

    const load=()=>{
        setLoading(true);

        api.get('/notifications')
            .then(r=>setNotifications(r.data.data || []))
            .catch(()=>{
                setNotifications([]);
            })
            .finally(()=>{
                setLoading(false);
            });
    };

    useEffect(()=>{
        load();
    },[]);

    const markRead=async(id)=>{
        try{
            await api.put(`/notifications/${id}/read`);

            setNotifications(prev =>
                prev.map(x =>
                    x.id===id
                        ?{...x,isRead:true}
                        :x
                )
            );
        }catch(e){
            console.error('Failed to mark notification as read',e);
        }
    };

    return (
        <div style={{
            minHeight:'100vh',
            background:'#f5f7fb',
            color:'#101936'
        }}>
            <header style={{
                height:'72px',
                background:'#ffffff',
                borderBottom:'1px solid #e7eaf1',
                display:'flex',
                alignItems:'center',
                justifyContent:'space-between',
                padding:'0 42px',
                boxSizing:'border-box'
            }}>
                <Link
                    to="/"
                    className="brand"
                    style={{textDecoration:'none'}}
                >
                    skillora<span>.</span>
                </Link>

                <div style={{
                    display:'flex',
                    alignItems:'center',
                    gap:'12px'
                }}>
                    <div style={{
                        width:'40px',
                        height:'40px',
                        borderRadius:'50%',
                        background:'#eeebff',
                        display:'flex',
                        alignItems:'center',
                        justifyContent:'center',
                        fontWeight:700,
                        color:'#4f46e5'
                    }}>
                        {(user?.name || 'U').charAt(0).toUpperCase()}
                    </div>
                </div>
            </header>

            <main style={{
                maxWidth:'1120px',
                margin:'0 auto',
                padding:'52px 28px 70px'
            }}>
                <div style={{
                    display:'flex',
                    alignItems:'flex-start',
                    justifyContent:'space-between',
                    gap:'24px',
                    marginBottom:'30px',
                    flexWrap:'wrap'
                }}>
                    <div>
                        <div style={{
                            fontSize:'12px',
                            fontWeight:800,
                            letterSpacing:'2px',
                            color:'#4f46e5',
                            marginBottom:'8px'
                        }}>
                            NOTIFICATIONS
                        </div>

                        <h1 style={{
                            margin:'0 0 8px',
                            fontSize:'42px',
                            lineHeight:1.1,
                            letterSpacing:'-1.5px'
                        }}>
                            Notifications
                        </h1>

                        <p style={{
                            margin:0,
                            color:'#68728a',
                            fontSize:'17px'
                        }}>
                            Stay updated with your Skillora activity.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn"
                        onClick={goBack}
                        style={{
                            display:'inline-flex',
                            alignItems:'center',
                            gap:'8px',
                            whiteSpace:'nowrap',
                            border:'0',
                            cursor:'pointer'
                        }}
                    >
                        ← Back to Dashboard
                    </button>
                </div>

                <section style={{
                    background:'#ffffff',
                    border:'1px solid #e5e8ef',
                    borderRadius:'20px',
                    padding:'28px',
                    boxShadow:'0 8px 30px rgba(16,25,54,0.05)'
                }}>
                    <div style={{
                        display:'flex',
                        alignItems:'center',
                        justifyContent:'space-between',
                        marginBottom:'20px'
                    }}>
                        <h2 style={{
                            margin:0,
                            fontSize:'21px'
                        }}>
                            Your notifications
                        </h2>

                        {notifications.length>0&&(
                            <span style={{
                                fontSize:'13px',
                                color:'#68728a'
                            }}>
                                {notifications.length} notification{notifications.length!==1?'s':''}
                            </span>
                        )}
                    </div>

                    {loading&&(
                        <div style={{
                            padding:'55px 20px',
                            textAlign:'center',
                            color:'#68728a'
                        }}>
                            Loading notifications…
                        </div>
                    )}

                    {!loading && notifications.map(x=>(
                        <div
                            key={x.id}
                            onClick={()=>{
                                if(!x.isRead) markRead(x.id);
                            }}
                            style={{
                                display:'flex',
                                alignItems:'center',
                                justifyContent:'space-between',
                                gap:'20px',
                                padding:'18px 20px',
                                marginBottom:'12px',
                                border:'1px solid #e8ebf2',
                                borderRadius:'14px',
                                background:x.isRead?'#ffffff':'#f8f7ff',
                                cursor:x.isRead?'default':'pointer',
                                transition:'0.2s'
                            }}
                        >
                            <div style={{minWidth:0}}>
                                <div style={{
                                    fontWeight:700,
                                    marginBottom:'5px'
                                }}>
                                    Notification
                                </div>

                                <p style={{
                                    margin:'0 0 7px',
                                    color:'#59647c',
                                    lineHeight:1.5
                                }}>
                                    {x.message || ''}
                                </p>

                                {x.createdAt&&(
                                    <span style={{
                                        fontSize:'12px',
                                        color:'#8a93a7'
                                    }}>
                                        {new Date(x.createdAt).toLocaleString()}
                                    </span>
                                )}
                            </div>

                            {!x.isRead&&(
                                <span style={{
                                    flexShrink:0,
                                    padding:'6px 10px',
                                    borderRadius:'999px',
                                    background:'#4f46e5',
                                    color:'#ffffff',
                                    fontSize:'11px',
                                    fontWeight:800,
                                    letterSpacing:'0.5px'
                                }}>
                                    NEW
                                </span>
                            )}
                        </div>
                    ))}

                    {!loading && !notifications.length&&(
                        <div style={{
                            minHeight:'230px',
                            display:'flex',
                            flexDirection:'column',
                            alignItems:'center',
                            justifyContent:'center',
                            textAlign:'center',
                            border:'1px dashed #dfe3eb',
                            borderRadius:'14px',
                            background:'#fafbfc',
                            color:'#68728a'
                        }}>
                            <div style={{
                                width:'54px',
                                height:'54px',
                                borderRadius:'50%',
                                background:'#eeebff',
                                display:'flex',
                                alignItems:'center',
                                justifyContent:'center',
                                fontSize:'24px',
                                marginBottom:'12px'
                            }}>
                                🔔
                            </div>

                            <strong style={{
                                color:'#101936',
                                fontSize:'16px',
                                marginBottom:'5px'
                            }}>
                                No notifications yet
                            </strong>

                            <span style={{fontSize:'14px'}}>
                                You’ll see project and account updates here.
                            </span>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}

function Simple({title,text}){
    return <div className="simple">
        <Link className="brand" to="/">
            skillora<span>.</span>
        </Link>

        <h1>{title}</h1>

        <p>{text}</p>

        <Link className="btn" to="/">
            Back home
        </Link>
    </div>
}

createRoot(document.getElementById('root')).render(
    <BrowserRouter>
        <AuthProvider>
            <App/>
        </AuthProvider>
    </BrowserRouter>
);