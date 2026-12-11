--
-- PostgreSQL database dump
--



-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

-- Started on 2026-12-11 11:35:03

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 258 (class 1255 OID 16735)
-- Name: calculate_leave_balance(integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.calculate_leave_balance(p_employee_id integer, p_leave_type_id integer) RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
  v_total INT;
  v_used INT;
BEGIN
  SELECT total_days INTO v_total
  FROM leave_types WHERE id = p_leave_type_id;

  SELECT COALESCE(SUM(total_days), 0) INTO v_used
  FROM leave_applications
  WHERE employee_id = p_employee_id
    AND leave_type_id = p_leave_type_id
    AND status = 'Approved';

  RETURN COALESCE(v_total, 0) - v_used;
END;
$$;


--
-- TOC entry 259 (class 1255 OID 16588)
-- Name: sp_approve_leave(integer, integer, text); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_approve_leave(IN p_leave_id integer, IN p_approver_id integer, IN p_remarks text)
    LANGUAGE plpgsql
    AS $$
DECLARE
  v_emp INT;
  v_type INT;
  v_days INT;
  v_status VARCHAR(30);
BEGIN
  SELECT employee_id, leave_type_id, total_days, status
  INTO v_emp, v_type, v_days, v_status
  FROM leave_applications
  WHERE id = p_leave_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Leave not found';
  END IF;

  IF v_status <> 'Pending' THEN
    RAISE EXCEPTION 'Leave is already %', v_status;
  END IF;

  IF v_emp = p_approver_id THEN
    RAISE EXCEPTION 'You cannot approve your own leave';
  END IF;

  UPDATE leave_applications
  SET status = 'Approved'
  WHERE id = p_leave_id;

  UPDATE leave_balance
  SET available_days = available_days - v_days
  WHERE employee_id = v_emp AND leave_type_id = v_type;

  INSERT INTO approval_history (leave_id, approved_by, action, remarks)
  VALUES (p_leave_id, p_approver_id, 'Approved', p_remarks);
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 242 (class 1259 OID 16557)
-- Name: approval_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.approval_history (
    id integer NOT NULL,
    leave_id integer,
    approved_by integer,
    action character varying(50),
    remarks text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 241 (class 1259 OID 16556)
-- Name: approval_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.approval_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5243 (class 0 OID 0)
-- Dependencies: 241
-- Name: approval_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.approval_history_id_seq OWNED BY public.approval_history.id;


--
-- TOC entry 248 (class 1259 OID 16647)
-- Name: asset_allocations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.asset_allocations (
    id integer NOT NULL,
    asset_id integer,
    employee_id integer,
    allocated_by integer,
    allocated_date date DEFAULT CURRENT_DATE,
    return_date date,
    status character varying(50) DEFAULT 'Allocated'::character varying
);


--
-- TOC entry 247 (class 1259 OID 16646)
-- Name: asset_allocations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.asset_allocations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5244 (class 0 OID 0)
-- Dependencies: 247
-- Name: asset_allocations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.asset_allocations_id_seq OWNED BY public.asset_allocations.id;


--
-- TOC entry 250 (class 1259 OID 16672)
-- Name: asset_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.asset_history (
    id integer NOT NULL,
    asset_id integer,
    action character varying(100),
    remarks text,
    created_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 249 (class 1259 OID 16671)
-- Name: asset_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.asset_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5245 (class 0 OID 0)
-- Dependencies: 249
-- Name: asset_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.asset_history_id_seq OWNED BY public.asset_history.id;


--
-- TOC entry 246 (class 1259 OID 16636)
-- Name: assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assets (
    id integer NOT NULL,
    asset_code character varying(50),
    asset_name character varying(200),
    asset_type character varying(100),
    purchase_date date,
    purchase_cost numeric(12,2),
    status character varying(50) DEFAULT 'Available'::character varying
);


--
-- TOC entry 245 (class 1259 OID 16635)
-- Name: assets_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.assets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5246 (class 0 OID 0)
-- Dependencies: 245
-- Name: assets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.assets_id_seq OWNED BY public.assets.id;


--
-- TOC entry 254 (class 1259 OID 16710)
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id integer NOT NULL,
    table_name character varying(100),
    action_type character varying(50),
    record_id integer,
    old_data jsonb,
    new_data jsonb,
    performed_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 253 (class 1259 OID 16709)
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.audit_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5247 (class 0 OID 0)
-- Dependencies: 253
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- TOC entry 226 (class 1259 OID 16439)
-- Name: departments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.departments (
    id integer NOT NULL,
    department_name character varying(100)
);


--
-- TOC entry 225 (class 1259 OID 16438)
-- Name: departments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.departments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5248 (class 0 OID 0)
-- Dependencies: 225
-- Name: departments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.departments_id_seq OWNED BY public.departments.id;


--
-- TOC entry 230 (class 1259 OID 16468)
-- Name: employee_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employee_images (
    id integer NOT NULL,
    employee_id integer,
    image_url text
);


--
-- TOC entry 229 (class 1259 OID 16467)
-- Name: employee_images_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.employee_images_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5249 (class 0 OID 0)
-- Dependencies: 229
-- Name: employee_images_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.employee_images_id_seq OWNED BY public.employee_images.id;


--
-- TOC entry 228 (class 1259 OID 16447)
-- Name: employee_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employee_profiles (
    id integer NOT NULL,
    user_id integer,
    department_id integer,
    phone character varying(20),
    address text,
    designation character varying(100),
    salary numeric(10,2),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 227 (class 1259 OID 16446)
-- Name: employee_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.employee_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5250 (class 0 OID 0)
-- Dependencies: 227
-- Name: employee_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.employee_profiles_id_seq OWNED BY public.employee_profiles.id;


--
-- TOC entry 234 (class 1259 OID 16491)
-- Name: employee_skills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employee_skills (
    id integer NOT NULL,
    employee_id integer,
    skill_id integer
);


--
-- TOC entry 233 (class 1259 OID 16490)
-- Name: employee_skills_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.employee_skills_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5251 (class 0 OID 0)
-- Dependencies: 233
-- Name: employee_skills_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.employee_skills_id_seq OWNED BY public.employee_skills.id;


--
-- TOC entry 240 (class 1259 OID 16535)
-- Name: leave_applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_applications (
    id integer NOT NULL,
    employee_id integer,
    leave_type_id integer,
    from_date date,
    to_date date,
    total_days integer,
    reason text,
    status character varying(30) DEFAULT 'Pending'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 239 (class 1259 OID 16534)
-- Name: leave_applications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.leave_applications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5252 (class 0 OID 0)
-- Dependencies: 239
-- Name: leave_applications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.leave_applications_id_seq OWNED BY public.leave_applications.id;


--
-- TOC entry 238 (class 1259 OID 16517)
-- Name: leave_balance; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_balance (
    id integer NOT NULL,
    employee_id integer,
    leave_type_id integer,
    available_days integer
);


--
-- TOC entry 237 (class 1259 OID 16516)
-- Name: leave_balance_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.leave_balance_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5253 (class 0 OID 0)
-- Dependencies: 237
-- Name: leave_balance_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.leave_balance_id_seq OWNED BY public.leave_balance.id;


--
-- TOC entry 236 (class 1259 OID 16509)
-- Name: leave_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_types (
    id integer NOT NULL,
    leave_name character varying(100),
    total_days integer
);


--
-- TOC entry 235 (class 1259 OID 16508)
-- Name: leave_types_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.leave_types_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5254 (class 0 OID 0)
-- Dependencies: 235
-- Name: leave_types_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.leave_types_id_seq OWNED BY public.leave_types.id;


--
-- TOC entry 252 (class 1259 OID 16693)
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    user_id integer,
    title character varying(200),
    message text,
    is_read boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 251 (class 1259 OID 16692)
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5255 (class 0 OID 0)
-- Dependencies: 251
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- TOC entry 222 (class 1259 OID 16408)
-- Name: password_reset; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_reset (
    id integer NOT NULL,
    user_id integer,
    token text,
    expires_at timestamp without time zone
);


--
-- TOC entry 221 (class 1259 OID 16407)
-- Name: password_reset_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.password_reset_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5256 (class 0 OID 0)
-- Dependencies: 221
-- Name: password_reset_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.password_reset_id_seq OWNED BY public.password_reset.id;


--
-- TOC entry 224 (class 1259 OID 16419)
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refresh_tokens (
    id integer NOT NULL,
    user_id integer,
    token text NOT NULL
);


--
-- TOC entry 223 (class 1259 OID 16418)
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.refresh_tokens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5257 (class 0 OID 0)
-- Dependencies: 223
-- Name: refresh_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.refresh_tokens_id_seq OWNED BY public.refresh_tokens.id;


--
-- TOC entry 232 (class 1259 OID 16483)
-- Name: skills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.skills (
    id integer NOT NULL,
    skill_name character varying(100)
);


--
-- TOC entry 231 (class 1259 OID 16482)
-- Name: skills_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.skills_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5258 (class 0 OID 0)
-- Dependencies: 231
-- Name: skills_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.skills_id_seq OWNED BY public.skills.id;


--
-- TOC entry 220 (class 1259 OID 16391)
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    email character varying(150) NOT NULL,
    password character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    role character varying(20) DEFAULT 'employee'::character varying,
    last_login timestamp without time zone,
    verified boolean DEFAULT false,
    verification_token text
);


--
-- TOC entry 219 (class 1259 OID 16390)
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5259 (class 0 OID 0)
-- Dependencies: 219
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- TOC entry 256 (class 1259 OID 16725)
-- Name: v_asset_status; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_asset_status AS
 SELECT a.asset_code,
    a.asset_name,
    a.asset_type,
    a.status,
    u.name AS assigned_to
   FROM ((public.assets a
     LEFT JOIN public.asset_allocations al ON (((al.asset_id = a.id) AND ((al.status)::text = 'Allocated'::text))))
     LEFT JOIN public.users u ON ((u.id = al.employee_id)));


--
-- TOC entry 257 (class 1259 OID 16730)
-- Name: v_department_stats; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_department_stats AS
 SELECT d.department_name,
    count(ep.id) AS employees,
    round(avg(ep.salary), 0) AS avg_salary
   FROM (public.departments d
     LEFT JOIN public.employee_profiles ep ON ((ep.department_id = d.id)))
  GROUP BY d.department_name;


--
-- TOC entry 255 (class 1259 OID 16720)
-- Name: v_employee_leave_summary; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_employee_leave_summary AS
 SELECT u.id AS user_id,
    u.name,
    count(la.id) AS total_requests,
    COALESCE(sum(la.total_days) FILTER (WHERE ((la.status)::text = 'Approved'::text)), (0)::bigint) AS approved_days,
    count(la.id) FILTER (WHERE ((la.status)::text = 'Pending'::text)) AS pending_requests
   FROM (public.users u
     LEFT JOIN public.leave_applications la ON ((la.employee_id = u.id)))
  GROUP BY u.id, u.name;


--
-- TOC entry 243 (class 1259 OID 16578)
-- Name: v_leave_details; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_leave_details AS
 SELECT la.id,
    u.name AS employee_name,
    lt.leave_name,
    la.from_date,
    la.to_date,
    la.total_days,
    la.status,
    la.reason
   FROM ((public.leave_applications la
     LEFT JOIN public.users u ON ((u.id = la.employee_id)))
     LEFT JOIN public.leave_types lt ON ((lt.id = la.leave_type_id)));


--
-- TOC entry 244 (class 1259 OID 16583)
-- Name: v_pending_approvals; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_pending_approvals AS
 SELECT id,
    employee_name,
    leave_name,
    from_date,
    to_date,
    total_days,
    status,
    reason
   FROM public.v_leave_details
  WHERE ((status)::text = 'Pending'::text);


--
-- TOC entry 4975 (class 2604 OID 16560)
-- Name: approval_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_history ALTER COLUMN id SET DEFAULT nextval('public.approval_history_id_seq'::regclass);


--
-- TOC entry 4979 (class 2604 OID 16650)
-- Name: asset_allocations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_allocations ALTER COLUMN id SET DEFAULT nextval('public.asset_allocations_id_seq'::regclass);


--
-- TOC entry 4982 (class 2604 OID 16675)
-- Name: asset_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_history ALTER COLUMN id SET DEFAULT nextval('public.asset_history_id_seq'::regclass);


--
-- TOC entry 4977 (class 2604 OID 16639)
-- Name: assets id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assets ALTER COLUMN id SET DEFAULT nextval('public.assets_id_seq'::regclass);


--
-- TOC entry 4987 (class 2604 OID 16713)
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- TOC entry 4964 (class 2604 OID 16442)
-- Name: departments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments ALTER COLUMN id SET DEFAULT nextval('public.departments_id_seq'::regclass);


--
-- TOC entry 4967 (class 2604 OID 16471)
-- Name: employee_images id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_images ALTER COLUMN id SET DEFAULT nextval('public.employee_images_id_seq'::regclass);


--
-- TOC entry 4965 (class 2604 OID 16450)
-- Name: employee_profiles id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_profiles ALTER COLUMN id SET DEFAULT nextval('public.employee_profiles_id_seq'::regclass);


--
-- TOC entry 4969 (class 2604 OID 16494)
-- Name: employee_skills id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_skills ALTER COLUMN id SET DEFAULT nextval('public.employee_skills_id_seq'::regclass);


--
-- TOC entry 4972 (class 2604 OID 16538)
-- Name: leave_applications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_applications ALTER COLUMN id SET DEFAULT nextval('public.leave_applications_id_seq'::regclass);


--
-- TOC entry 4971 (class 2604 OID 16520)
-- Name: leave_balance id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_balance ALTER COLUMN id SET DEFAULT nextval('public.leave_balance_id_seq'::regclass);


--
-- TOC entry 4970 (class 2604 OID 16512)
-- Name: leave_types id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_types ALTER COLUMN id SET DEFAULT nextval('public.leave_types_id_seq'::regclass);


--
-- TOC entry 4984 (class 2604 OID 16696)
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- TOC entry 4962 (class 2604 OID 16411)
-- Name: password_reset id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset ALTER COLUMN id SET DEFAULT nextval('public.password_reset_id_seq'::regclass);


--
-- TOC entry 4963 (class 2604 OID 16422)
-- Name: refresh_tokens id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens ALTER COLUMN id SET DEFAULT nextval('public.refresh_tokens_id_seq'::regclass);


--
-- TOC entry 4968 (class 2604 OID 16486)
-- Name: skills id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skills ALTER COLUMN id SET DEFAULT nextval('public.skills_id_seq'::regclass);


--
-- TOC entry 4958 (class 2604 OID 16394)
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- TOC entry 5227 (class 0 OID 16557)
-- Dependencies: 242
-- Data for Name: approval_history; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.approval_history VALUES (1, 1, 2, 'Approved', 'Manager Approved', '2026-12-08 22:16:11.668725');
INSERT INTO public.approval_history VALUES (2, 1, 3, 'Approved', 'HR Approved', '2026-12-08 22:16:11.668725');
INSERT INTO public.approval_history VALUES (3, 3, 2, 'Approved', 'Manager Approved', '2026-12-08 22:16:11.668725');
INSERT INTO public.approval_history VALUES (4, 3, 3, 'Approved', 'HR Approved', '2026-12-08 22:16:11.668725');
INSERT INTO public.approval_history VALUES (5, 5, 2, 'Rejected', 'Insufficient Reason', '2026-12-08 22:16:11.668725');
INSERT INTO public.approval_history VALUES (6, 6, 2, 'Approved', 'Approved', '2026-12-09 06:46:12.643');
INSERT INTO public.approval_history VALUES (7, 7, 2, 'Approved', 'Approved', '2026-12-09 09:53:54.983');
INSERT INTO public.approval_history VALUES (8, 2, 2, 'Approved', 'Approved', '2026-12-09 16:51:17.43');


--
-- TOC entry 5231 (class 0 OID 16647)
-- Dependencies: 248
-- Data for Name: asset_allocations; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.asset_allocations VALUES (1, 1, 4, 3, '2026-12-09', '2026-12-09', 'Damaged');
INSERT INTO public.asset_allocations VALUES (2, 2, 4, 3, '2026-12-09', '2026-12-09', 'Returned');
INSERT INTO public.asset_allocations VALUES (3, 2, 9, 1, '2026-12-09', NULL, 'Allocated');


--
-- TOC entry 5233 (class 0 OID 16672)
-- Dependencies: 250
-- Data for Name: asset_history; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.asset_history VALUES (1, 1, 'Assigned', 'Assigned to Amit Patel', 3, '2026-12-09 06:04:05.079');
INSERT INTO public.asset_history VALUES (2, 1, 'Damaged', 'Marked as Damaged', 3, '2026-12-09 06:04:55.035');
INSERT INTO public.asset_history VALUES (3, 2, 'Assigned', 'Assigned to Amit Patel', 3, '2026-12-09 06:42:40.828');
INSERT INTO public.asset_history VALUES (4, 2, 'Returned', 'Marked as Returned', 3, '2026-12-09 06:43:44.762');
INSERT INTO public.asset_history VALUES (5, 2, 'Assigned', 'Assigned to Pooja Shah', 1, '2026-12-09 09:18:09.113');


--
-- TOC entry 5229 (class 0 OID 16636)
-- Dependencies: 246
-- Data for Name: assets; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.assets VALUES (3, 'MON-001', 'Dell 24 inch Monitor', 'Monitor', '2026-03-05', 12000.00, 'Available');
INSERT INTO public.assets VALUES (4, 'MOU-001', 'Logitech Mouse', 'Mouse', '2026-03-20', 800.00, 'Available');
INSERT INTO public.assets VALUES (5, 'IDC-001', 'Employee ID Card', 'ID Card', '2026-04-01', 150.00, 'Available');
INSERT INTO public.assets VALUES (1, 'LAP-001', 'Dell Latitude 5420', 'Laptop', '2026-01-10', 65000.00, 'Damaged');
INSERT INTO public.assets VALUES (2, 'LAP-002', 'HP ProBook 450', 'Laptop', '2026-02-15', 58000.00, 'Allocated');


--
-- TOC entry 5237 (class 0 OID 16710)
-- Dependencies: 254
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.audit_logs VALUES (1, 'employee_profiles', 'UPDATE', 10, '{"phone": "9876543219", "salary": "42000", "address": "Indore", "designation": "Accountant", "department_id": 4}', '{"phone": "9876543219", "salary": "42010", "address": "Indore", "designation": "Accountant", "department_id": 4}', 1, '2026-12-09 09:15:12.94');
INSERT INTO public.audit_logs VALUES (2, 'employee_profiles', 'UPDATE', 10, '{"phone": "9876543219", "salary": "42010", "address": "Indore", "designation": "Accountant", "department_id": 4}', '{"phone": "9876543219", "salary": "50000", "address": "Indore", "designation": "Accountant", "department_id": 4}', 1, '2026-12-09 09:17:16.046');
INSERT INTO public.audit_logs VALUES (3, 'assets', 'ASSIGN', 2, '{"status": "Available"}', '{"status": "Allocated", "employee_id": 9}', 1, '2026-12-09 09:18:09.125');
INSERT INTO public.audit_logs VALUES (4, 'leave_applications', 'CREATE', 7, NULL, '{"id": 7, "reason": "Travel", "status": "Pending", "to_date": "2026-12-20T00:00:00.000Z", "from_date": "2026-12-15T00:00:00.000Z", "created_at": "2026-12-09T09:53:10.668Z", "total_days": 6, "employee_id": 4, "leave_type_id": 1}', 4, '2026-12-09 09:53:10.672');
INSERT INTO public.audit_logs VALUES (5, 'leave_applications', 'APPROVE', 7, '{"status": "Pending"}', '{"status": "Approved"}', 2, '2026-12-09 09:53:54.993');
INSERT INTO public.audit_logs VALUES (6, 'employee_profiles', 'UPDATE', 10, '{"phone": "9876543219", "salary": "50000", "address": "Indore", "designation": "Accountant", "department_id": 4}', '{"phone": "9876543219", "salary": "50000", "address": "Indore", "designation": "Accountant", "department_id": 4}', 1, '2026-12-09 10:43:16.703');
INSERT INTO public.audit_logs VALUES (7, 'leave_applications', 'APPROVE', 2, '{"status": "Pending"}', '{"status": "Approved"}', 2, '2026-12-09 16:51:17.479');


--
-- TOC entry 5211 (class 0 OID 16439)
-- Dependencies: 226
-- Data for Name: departments; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.departments VALUES (1, 'Software Development');
INSERT INTO public.departments VALUES (2, 'Quality Assurance');
INSERT INTO public.departments VALUES (3, 'Human Resources');
INSERT INTO public.departments VALUES (4, 'Finance');
INSERT INTO public.departments VALUES (5, 'Digital Marketing');
INSERT INTO public.departments VALUES (6, 'Sales');
INSERT INTO public.departments VALUES (7, 'Operations');
INSERT INTO public.departments VALUES (8, 'Technical Support');


--
-- TOC entry 5215 (class 0 OID 16468)
-- Dependencies: 230
-- Data for Name: employee_images; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- TOC entry 5213 (class 0 OID 16447)
-- Dependencies: 228
-- Data for Name: employee_profiles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.employee_profiles VALUES (1, 1, 1, '9876543210', 'Indore', 'Director', 150000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (2, 2, 1, '9876543211', 'Indore', 'Project Manager', 85000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (3, 3, 3, '9876543212', 'Indore', 'HR Manager', 70000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (4, 4, 1, '9876543213', 'Indore', 'React Developer', 45000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (5, 5, 1, '9876543214', 'Indore', 'Node Developer', 50000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (6, 6, 2, '9876543215', 'Indore', 'QA Engineer', 40000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (7, 7, 5, '9876543216', 'Indore', 'Marketing Executive', 35000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (8, 8, 6, '9876543217', 'Indore', 'Sales Executive', 38000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (9, 9, 8, '9876543218', 'Indore', 'Support Engineer', 32000.00, '2026-12-08 22:16:11.668725');
INSERT INTO public.employee_profiles VALUES (10, 10, 4, '9876543219', 'Indore', 'Accountant', 50000.00, '2026-12-08 22:16:11.668725');


--
-- TOC entry 5219 (class 0 OID 16491)
-- Dependencies: 234
-- Data for Name: employee_skills; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.employee_skills VALUES (1, 4, 1);
INSERT INTO public.employee_skills VALUES (2, 4, 4);
INSERT INTO public.employee_skills VALUES (3, 4, 5);
INSERT INTO public.employee_skills VALUES (4, 5, 2);
INSERT INTO public.employee_skills VALUES (5, 5, 3);
INSERT INTO public.employee_skills VALUES (6, 5, 4);
INSERT INTO public.employee_skills VALUES (7, 6, 9);
INSERT INTO public.employee_skills VALUES (8, 7, 4);
INSERT INTO public.employee_skills VALUES (9, 8, 10);
INSERT INTO public.employee_skills VALUES (10, 9, 2);
INSERT INTO public.employee_skills VALUES (11, 9, 3);
INSERT INTO public.employee_skills VALUES (15, 10, 8);


--
-- TOC entry 5225 (class 0 OID 16535)
-- Dependencies: 240
-- Data for Name: leave_applications; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.leave_applications VALUES (1, 4, 1, '2026-06-01', '2026-06-03', 3, 'Family Function', 'Approved', '2026-12-08 22:16:11.668725');
INSERT INTO public.leave_applications VALUES (3, 6, 1, '2026-05-20', '2026-05-21', 2, 'Personal Work', 'Approved', '2026-12-08 22:16:11.668725');
INSERT INTO public.leave_applications VALUES (4, 7, 1, '2026-06-15', '2026-06-17', 3, 'Travel', 'Pending', '2026-12-08 22:16:11.668725');
INSERT INTO public.leave_applications VALUES (5, 8, 2, '2026-06-18', '2026-06-20', 3, 'Medical', 'Rejected', '2026-12-08 22:16:11.668725');
INSERT INTO public.leave_applications VALUES (6, 4, 2, '2026-12-09', '2026-12-12', 4, 'cold', 'Approved', '2026-12-09 06:45:14.994');
INSERT INTO public.leave_applications VALUES (7, 4, 1, '2026-12-15', '2026-12-20', 6, 'Travel', 'Approved', '2026-12-09 09:53:10.668');
INSERT INTO public.leave_applications VALUES (2, 5, 2, '2026-06-10', '2026-06-11', 2, 'Fever', 'Approved', '2026-12-08 22:16:11.668725');


--
-- TOC entry 5223 (class 0 OID 16517)
-- Dependencies: 238
-- Data for Name: leave_balance; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.leave_balance VALUES (3, 5, 1, 12);
INSERT INTO public.leave_balance VALUES (5, 6, 1, 8);
INSERT INTO public.leave_balance VALUES (6, 6, 2, 6);
INSERT INTO public.leave_balance VALUES (7, 7, 1, 10);
INSERT INTO public.leave_balance VALUES (8, 7, 2, 7);
INSERT INTO public.leave_balance VALUES (9, 8, 1, 12);
INSERT INTO public.leave_balance VALUES (10, 8, 2, 10);
INSERT INTO public.leave_balance VALUES (2, 4, 2, 4);
INSERT INTO public.leave_balance VALUES (1, 4, 1, 4);
INSERT INTO public.leave_balance VALUES (4, 5, 2, 8);


--
-- TOC entry 5221 (class 0 OID 16509)
-- Dependencies: 236
-- Data for Name: leave_types; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.leave_types VALUES (1, 'Casual Leave', 12);
INSERT INTO public.leave_types VALUES (2, 'Sick Leave', 10);
INSERT INTO public.leave_types VALUES (3, 'Earned Leave', 15);
INSERT INTO public.leave_types VALUES (4, 'Maternity Leave', 90);


--
-- TOC entry 5235 (class 0 OID 16693)
-- Dependencies: 252
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.notifications VALUES (1, 4, 'Asset Assigned', 'Dell Latitude 5420 assigned successfully', true, '2026-12-09 06:04:05.085');
INSERT INTO public.notifications VALUES (2, 4, 'Asset Assigned', 'HP ProBook 450 assigned successfully', true, '2026-12-09 06:42:40.83');
INSERT INTO public.notifications VALUES (3, 4, 'Leave Approved', 'Your leave has been approved', true, '2026-12-09 06:46:12.643');
INSERT INTO public.notifications VALUES (4, 9, 'Asset Assigned', 'HP ProBook 450 assigned successfully', true, '2026-12-09 09:18:09.121');
INSERT INTO public.notifications VALUES (6, 5, 'Leave Approved', 'Your leave has been approved', true, '2026-12-09 16:51:17.43');
INSERT INTO public.notifications VALUES (5, 4, 'Leave Approved', 'Your leave has been approved', true, '2026-12-09 09:53:54.983');


--
-- TOC entry 5207 (class 0 OID 16408)
-- Dependencies: 222
-- Data for Name: password_reset; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.password_reset VALUES (1, 3, 'd94844916b840d73d19cd192f7dd2af94a122bfc652de8cb460ad37181da1243', '2026-12-03 18:44:07.720596');
INSERT INTO public.password_reset VALUES (2, 3, 'a534523825ea5b05c34798ad28d47632790dae7175bd34da671e4e2d54a25e11', '2026-12-03 18:44:16.152222');
INSERT INTO public.password_reset VALUES (3, 3, '74a21b290f7ba9571dc0c0306173a5245c1b08a54152f66ab641fe115797e2e1', '2026-12-03 18:45:58.902376');
INSERT INTO public.password_reset VALUES (4, 3, '7e308f6898d045bf133bc52c2ee78cf60d246950cb70bfb0484da989238bec96', '2026-12-03 18:45:59.223892');
INSERT INTO public.password_reset VALUES (5, 3, '8510b52ae9e7314a2a6928acea2b0a4c6a37422e78fd57cd90f8b6e4e647ae28', '2026-12-03 18:51:09.74943');


--
-- TOC entry 5209 (class 0 OID 16419)
-- Dependencies: 224
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.refresh_tokens VALUES (1, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2NzQ5MDI3LCJleHAiOjE3OTkzNDEwMjd9.5IBsg47n64tQpM2cKd5bGYbxuxQnXX0kH6zleArUAAY');
INSERT INTO public.refresh_tokens VALUES (2, 3, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiaWF0IjoxNzk2Nzk1ODIzLCJleHAiOjE3OTkzODc4MjN9.slSLr5kfvyu-cAzXeMf6lcssXX39eTP1eFGT1Sw2Ufo');
INSERT INTO public.refresh_tokens VALUES (3, 4, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NCwiaWF0IjoxNzk2Nzk2MzYzLCJleHAiOjE3OTkzODgzNjN9.e0luzXOT5CTUlTtkIasgreYgMXCDEpqUHwEfMyDQsE0');
INSERT INTO public.refresh_tokens VALUES (4, 4, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NCwiaWF0IjoxNzk2Nzk4MzE2LCJleHAiOjE3OTkzOTAzMTZ9.Xu0zrkAPVKf0AmR-wqXT5k2jl9AcQuI74_nD0YpO9Uw');
INSERT INTO public.refresh_tokens VALUES (5, 3, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiaWF0IjoxNzk2Nzk4NTE0LCJleHAiOjE3OTkzOTA1MTR9.OS6mHv2cEPttVNskhJBX7j1N-2uvDyHiALq1Ihz3vvo');
INSERT INTO public.refresh_tokens VALUES (6, 4, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NCwiaWF0IjoxNzk2Nzk4NjU1LCJleHAiOjE3OTkzOTA2NTV9.Ray-_dH9tbmCfwt1AhbI97ZjzuWzovbXC7USY4d_Prw');
INSERT INTO public.refresh_tokens VALUES (7, 2, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MiwiaWF0IjoxNzk2Nzk4NzU0LCJleHAiOjE3OTkzOTA3NTR9.mRi3nYIO0tEZjC6kiZaBnO3VXWtkusWMh7oB7s0VnTY');
INSERT INTO public.refresh_tokens VALUES (8, 4, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NCwiaWF0IjoxNzk2Nzk4Nzk3LCJleHAiOjE3OTkzOTA3OTd9.7aEd2uChN_bX4qfYla2N6ti6-V0QB9Wxacxn1mL2Mnw');
INSERT INTO public.refresh_tokens VALUES (9, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2ODA3NTYxLCJleHAiOjE3OTkzOTk1NjF9.-bWET_HPWeiB1XHCc8X8IyqSMhKPg3ieMJ8sO7oC_j8');
INSERT INTO public.refresh_tokens VALUES (10, 9, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6OSwiaWF0IjoxNzk2ODA3OTgxLCJleHAiOjE3OTkzOTk5ODF9.SLcpdCPTFsE36amzZM-f2C_LV3WuCOihc2H6Z-Uj6iw');
INSERT INTO public.refresh_tokens VALUES (11, 4, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NCwiaWF0IjoxNzk2ODA5OTEwLCJleHAiOjE3OTk0MDE5MTB9.fKgWdUNpeaRJuZjlHaOn_8WGgj2zAtAfiJgBSU-35V4');
INSERT INTO public.refresh_tokens VALUES (12, 2, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MiwiaWF0IjoxNzk2ODEwMDIwLCJleHAiOjE3OTk0MDIwMjB9.TgxJzo-TvNxBmafhUQ-lHg7OFt-32XuM8vkFIhbnSK8');
INSERT INTO public.refresh_tokens VALUES (13, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2ODEyMzc3LCJleHAiOjE3OTk0MDQzNzd9.N9HRqduSmngfqsB7FHxEJ-wXr3ZK-Z5ZTK_va3CIN8M');
INSERT INTO public.refresh_tokens VALUES (14, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2ODEyODAzLCJleHAiOjE3OTk0MDQ4MDN9.Is4ubsq7YgFzZwHyye61f3uv2yHYNLM-ybWX8fa1zgU');
INSERT INTO public.refresh_tokens VALUES (15, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2ODIxODIzLCJleHAiOjE3OTk0MTM4MjN9.WKzXNOAr5-OruGzlNXw9URBMT2LU7bGSKfq-Aj_R3gE');
INSERT INTO public.refresh_tokens VALUES (16, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2ODMzMTczLCJleHAiOjE3OTk0MjUxNzN9.0wci4_zLlQ_BDq90PGzE90Ufpt203Ta7tBG2IwySXmw');
INSERT INTO public.refresh_tokens VALUES (17, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2ODMzMzQwLCJleHAiOjE3OTk0MjUzNDB9.nNQi_BveJkmDg0m3r59rGOH7YstcEBLlciyE2Cz_r0k');
INSERT INTO public.refresh_tokens VALUES (18, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2ODM0OTYyLCJleHAiOjE3OTk0MjY5NjJ9.8Pq0uMysEv11HqQbusjiRaI3OJQSXMKJJ0hXGdzfwRI');
INSERT INTO public.refresh_tokens VALUES (19, 2, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MiwiaWF0IjoxNzk2ODM1MDUxLCJleHAiOjE3OTk0MjcwNTF9._0oUwQZ9Qv9mFqL4_DsNKwqII0UKSDF2um1ncKzbWIw');
INSERT INTO public.refresh_tokens VALUES (20, 5, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NSwiaWF0IjoxNzk2ODM1MTQ4LCJleHAiOjE3OTk0MjcxNDh9.GRvjvLheTYTpoZJm_nDSxHooaAPc0ZVABguw6X_8Fhc');
INSERT INTO public.refresh_tokens VALUES (21, 4, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NCwiaWF0IjoxNzk2ODgxOTk2LCJleHAiOjE3OTk0NzM5OTZ9.bY2vSEN5n42wD8K08Jw1K3vpFljQlymjjo2kBnNIKsw');
INSERT INTO public.refresh_tokens VALUES (22, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2OTA0NTc4LCJleHAiOjE3OTk0OTY1Nzh9.s7Ssx226J0-KJg8geV5mOCGtiI6q2jxTPlHAhyIYCic');
INSERT INTO public.refresh_tokens VALUES (23, 4, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NCwiaWF0IjoxNzk2OTA0NzA0LCJleHAiOjE3OTk0OTY3MDR9.tCwQqlMFARpcFIoTuQ14N7-ArdD2Npc3SuUKVHWUmzg');
INSERT INTO public.refresh_tokens VALUES (24, 2, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MiwiaWF0IjoxNzk2OTA0ODcwLCJleHAiOjE3OTk0OTY4NzB9.yyYvc-oKMZPhuP23kYY5VtrASW0xlQEvhPzCc1wAPAE');
INSERT INTO public.refresh_tokens VALUES (25, 1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk2OTA0OTkxLCJleHAiOjE3OTk0OTY5OTF9.UPAXnOTFtFkn54FcdPHszxP83qubjtOKpY6RPMQ6FIE');
INSERT INTO public.refresh_tokens VALUES (26, 3, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiaWF0IjoxNzk2OTA1MDY5LCJleHAiOjE3OTk0OTcwNjl9.mVHhr_0ipm98IXsTPQlDimpM1ex3T8bTg4vDeIpZeWE');


--
-- TOC entry 5217 (class 0 OID 16483)
-- Dependencies: 232
-- Data for Name: skills; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.skills VALUES (1, 'React');
INSERT INTO public.skills VALUES (2, 'NodeJS');
INSERT INTO public.skills VALUES (3, 'PostgreSQL');
INSERT INTO public.skills VALUES (4, 'JavaScript');
INSERT INTO public.skills VALUES (5, 'HTML');
INSERT INTO public.skills VALUES (6, 'CSS');
INSERT INTO public.skills VALUES (7, 'MongoDB');
INSERT INTO public.skills VALUES (8, 'Python');
INSERT INTO public.skills VALUES (9, 'Testing');
INSERT INTO public.skills VALUES (10, 'Salesforce');


--
-- TOC entry 5205 (class 0 OID 16391)
-- Dependencies: 220
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.users VALUES (6, 'Rohit Singh', 'rohit@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'employee', NULL, true, NULL);
INSERT INTO public.users VALUES (7, 'Anjali Gupta', 'anjali@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'employee', NULL, true, NULL);
INSERT INTO public.users VALUES (8, 'Vikas Mehta', 'vikas@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'employee', NULL, true, NULL);
INSERT INTO public.users VALUES (10, 'Sandeep Kumar', 'sandeep@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'employee', NULL, true, NULL);
INSERT INTO public.users VALUES (9, 'Pooja Shah', 'pooja@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'employee', '2026-12-09 09:19:41.93', true, NULL);
INSERT INTO public.users VALUES (5, 'Neha Jain', 'neha@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'employee', '2026-12-09 16:52:28.99', true, NULL);
INSERT INTO public.users VALUES (4, 'Amit Patel', 'amit@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'employee', '2026-12-10 12:11:44.824', true, NULL);
INSERT INTO public.users VALUES (2, 'Rahul Sharma', 'rahul@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'manager', '2026-12-10 12:14:30.35', true, NULL);
INSERT INTO public.users VALUES (1, 'Pranay Gupta', 'pranay@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'admin', '2026-12-10 12:16:31.111', true, NULL);
INSERT INTO public.users VALUES (3, 'Priya Verma', 'priya@isoftzone.com', '$2b$10$DMQ2myI0N8BuTZrYy2yzNOcNS6E8Ls9cU1ncDdNxdzgLae.XWVZXK', '2026-12-08 22:16:11.668725', 'hr', '2026-12-10 12:17:49.709', true, NULL);


--
-- TOC entry 5260 (class 0 OID 0)
-- Dependencies: 241
-- Name: approval_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.approval_history_id_seq', 8, true);


--
-- TOC entry 5261 (class 0 OID 0)
-- Dependencies: 247
-- Name: asset_allocations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.asset_allocations_id_seq', 3, true);


--
-- TOC entry 5262 (class 0 OID 0)
-- Dependencies: 249
-- Name: asset_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.asset_history_id_seq', 5, true);


--
-- TOC entry 5263 (class 0 OID 0)
-- Dependencies: 245
-- Name: assets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.assets_id_seq', 6, true);


--
-- TOC entry 5264 (class 0 OID 0)
-- Dependencies: 253
-- Name: audit_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.audit_logs_id_seq', 7, true);


--
-- TOC entry 5265 (class 0 OID 0)
-- Dependencies: 225
-- Name: departments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.departments_id_seq', 10, true);


--
-- TOC entry 5266 (class 0 OID 0)
-- Dependencies: 229
-- Name: employee_images_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.employee_images_id_seq', 1, false);


--
-- TOC entry 5267 (class 0 OID 0)
-- Dependencies: 227
-- Name: employee_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.employee_profiles_id_seq', 10, true);


--
-- TOC entry 5268 (class 0 OID 0)
-- Dependencies: 233
-- Name: employee_skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.employee_skills_id_seq', 15, true);


--
-- TOC entry 5269 (class 0 OID 0)
-- Dependencies: 239
-- Name: leave_applications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.leave_applications_id_seq', 7, true);


--
-- TOC entry 5270 (class 0 OID 0)
-- Dependencies: 237
-- Name: leave_balance_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.leave_balance_id_seq', 10, true);


--
-- TOC entry 5271 (class 0 OID 0)
-- Dependencies: 235
-- Name: leave_types_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.leave_types_id_seq', 4, true);


--
-- TOC entry 5272 (class 0 OID 0)
-- Dependencies: 251
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.notifications_id_seq', 6, true);


--
-- TOC entry 5273 (class 0 OID 0)
-- Dependencies: 221
-- Name: password_reset_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.password_reset_id_seq', 10, true);


--
-- TOC entry 5274 (class 0 OID 0)
-- Dependencies: 223
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.refresh_tokens_id_seq', 26, true);


--
-- TOC entry 5275 (class 0 OID 0)
-- Dependencies: 231
-- Name: skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.skills_id_seq', 10, true);


--
-- TOC entry 5276 (class 0 OID 0)
-- Dependencies: 219
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 10, true);


--
-- TOC entry 5018 (class 2606 OID 16566)
-- Name: approval_history approval_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_history
    ADD CONSTRAINT approval_history_pkey PRIMARY KEY (id);


--
-- TOC entry 5025 (class 2606 OID 16655)
-- Name: asset_allocations asset_allocations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_allocations
    ADD CONSTRAINT asset_allocations_pkey PRIMARY KEY (id);


--
-- TOC entry 5027 (class 2606 OID 16681)
-- Name: asset_history asset_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_history
    ADD CONSTRAINT asset_history_pkey PRIMARY KEY (id);


--
-- TOC entry 5020 (class 2606 OID 16645)
-- Name: assets assets_asset_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT assets_asset_code_key UNIQUE (asset_code);


--
-- TOC entry 5022 (class 2606 OID 16643)
-- Name: assets assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT assets_pkey PRIMARY KEY (id);


--
-- TOC entry 5032 (class 2606 OID 16719)
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- TOC entry 4999 (class 2606 OID 16445)
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- TOC entry 5004 (class 2606 OID 16476)
-- Name: employee_images employee_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_images
    ADD CONSTRAINT employee_images_pkey PRIMARY KEY (id);


--
-- TOC entry 5001 (class 2606 OID 16456)
-- Name: employee_profiles employee_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_profiles
    ADD CONSTRAINT employee_profiles_pkey PRIMARY KEY (id);


--
-- TOC entry 5008 (class 2606 OID 16497)
-- Name: employee_skills employee_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_skills
    ADD CONSTRAINT employee_skills_pkey PRIMARY KEY (id);


--
-- TOC entry 5016 (class 2606 OID 16545)
-- Name: leave_applications leave_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_applications
    ADD CONSTRAINT leave_applications_pkey PRIMARY KEY (id);


--
-- TOC entry 5012 (class 2606 OID 16523)
-- Name: leave_balance leave_balance_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_balance
    ADD CONSTRAINT leave_balance_pkey PRIMARY KEY (id);


--
-- TOC entry 5010 (class 2606 OID 16515)
-- Name: leave_types leave_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_types
    ADD CONSTRAINT leave_types_pkey PRIMARY KEY (id);


--
-- TOC entry 5030 (class 2606 OID 16703)
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- TOC entry 4995 (class 2606 OID 16416)
-- Name: password_reset password_reset_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset
    ADD CONSTRAINT password_reset_pkey PRIMARY KEY (id);


--
-- TOC entry 4997 (class 2606 OID 16428)
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- TOC entry 5006 (class 2606 OID 16489)
-- Name: skills skills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_pkey PRIMARY KEY (id);


--
-- TOC entry 4991 (class 2606 OID 16405)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 4993 (class 2606 OID 16403)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 5023 (class 1259 OID 16740)
-- Name: idx_assets_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assets_status ON public.assets USING btree (status);


--
-- TOC entry 5033 (class 1259 OID 16742)
-- Name: idx_audit_table_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_table_date ON public.audit_logs USING btree (table_name, created_at);


--
-- TOC entry 5002 (class 1259 OID 16739)
-- Name: idx_emp_department; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_emp_department ON public.employee_profiles USING btree (department_id);


--
-- TOC entry 5013 (class 1259 OID 16737)
-- Name: idx_leave_employee; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leave_employee ON public.leave_applications USING btree (employee_id);


--
-- TOC entry 5014 (class 1259 OID 16738)
-- Name: idx_leave_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leave_status ON public.leave_applications USING btree (status);


--
-- TOC entry 5028 (class 1259 OID 16741)
-- Name: idx_notif_user_read; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notif_user_read ON public.notifications USING btree (user_id, is_read);


--
-- TOC entry 4989 (class 1259 OID 16736)
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- TOC entry 5044 (class 2606 OID 16572)
-- Name: approval_history approval_history_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_history
    ADD CONSTRAINT approval_history_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id);


--
-- TOC entry 5045 (class 2606 OID 16567)
-- Name: approval_history approval_history_leave_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_history
    ADD CONSTRAINT approval_history_leave_id_fkey FOREIGN KEY (leave_id) REFERENCES public.leave_applications(id);


--
-- TOC entry 5046 (class 2606 OID 16666)
-- Name: asset_allocations asset_allocations_allocated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_allocations
    ADD CONSTRAINT asset_allocations_allocated_by_fkey FOREIGN KEY (allocated_by) REFERENCES public.users(id);


--
-- TOC entry 5047 (class 2606 OID 16656)
-- Name: asset_allocations asset_allocations_asset_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_allocations
    ADD CONSTRAINT asset_allocations_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.assets(id);


--
-- TOC entry 5048 (class 2606 OID 16661)
-- Name: asset_allocations asset_allocations_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_allocations
    ADD CONSTRAINT asset_allocations_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.users(id);


--
-- TOC entry 5049 (class 2606 OID 16682)
-- Name: asset_history asset_history_asset_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_history
    ADD CONSTRAINT asset_history_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.assets(id);


--
-- TOC entry 5050 (class 2606 OID 16687)
-- Name: asset_history asset_history_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset_history
    ADD CONSTRAINT asset_history_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- TOC entry 5037 (class 2606 OID 16477)
-- Name: employee_images employee_images_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_images
    ADD CONSTRAINT employee_images_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employee_profiles(id);


--
-- TOC entry 5035 (class 2606 OID 16462)
-- Name: employee_profiles employee_profiles_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_profiles
    ADD CONSTRAINT employee_profiles_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);


--
-- TOC entry 5036 (class 2606 OID 16457)
-- Name: employee_profiles employee_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_profiles
    ADD CONSTRAINT employee_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5038 (class 2606 OID 16498)
-- Name: employee_skills employee_skills_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_skills
    ADD CONSTRAINT employee_skills_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employee_profiles(id);


--
-- TOC entry 5039 (class 2606 OID 16503)
-- Name: employee_skills employee_skills_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_skills
    ADD CONSTRAINT employee_skills_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(id);


--
-- TOC entry 5042 (class 2606 OID 16546)
-- Name: leave_applications leave_applications_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_applications
    ADD CONSTRAINT leave_applications_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.users(id);


--
-- TOC entry 5043 (class 2606 OID 16551)
-- Name: leave_applications leave_applications_leave_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_applications
    ADD CONSTRAINT leave_applications_leave_type_id_fkey FOREIGN KEY (leave_type_id) REFERENCES public.leave_types(id);


--
-- TOC entry 5040 (class 2606 OID 16524)
-- Name: leave_balance leave_balance_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_balance
    ADD CONSTRAINT leave_balance_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.users(id);


--
-- TOC entry 5041 (class 2606 OID 16529)
-- Name: leave_balance leave_balance_leave_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_balance
    ADD CONSTRAINT leave_balance_leave_type_id_fkey FOREIGN KEY (leave_type_id) REFERENCES public.leave_types(id);


--
-- TOC entry 5051 (class 2606 OID 16704)
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- TOC entry 5034 (class 2606 OID 16429)
-- Name: refresh_tokens refresh_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


-- Completed on 2026-12-11 11:35:03

--
-- PostgreSQL database dump complete
--

