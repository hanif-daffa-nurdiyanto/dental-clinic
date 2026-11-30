--
-- PostgreSQL database dump
--

\restrict 6paXKLgvh9DMds8oe1CEUmQnhne2RtXQSAgYg0JOolkam3Ng6gCZZ1ys2gKYatk

-- Dumped from database version 15.19 (Homebrew)
-- Dumped by pg_dump version 18.6 (Homebrew)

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
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


--
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION btree_gist IS 'support for indexing common datatypes in GiST';


--
-- Name: AlcoholFrequency; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AlcoholFrequency" AS ENUM (
    'NEVER',
    'OCCASIONALLY',
    'WEEKLY',
    'DAILY'
);


--
-- Name: Allergy; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Allergy" AS ENUM (
    'PENICILLIN',
    'LATEX',
    'LOCAL_ANESTHETIC',
    'ASPIRIN_NSAIDS',
    'OTHER',
    'NONE'
);


--
-- Name: AppointmentEventType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AppointmentEventType" AS ENUM (
    'CREATED',
    'RESCHEDULED',
    'CANCELLED',
    'COMPLETED',
    'NO_SHOW'
);


--
-- Name: AppointmentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AppointmentStatus" AS ENUM (
    'CONFIRMED',
    'COMPLETED',
    'CANCELLED',
    'NO_SHOW'
);


--
-- Name: ClinicalPaymentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ClinicalPaymentStatus" AS ENUM (
    'PENDING',
    'SETTLED',
    'VOIDED'
);


--
-- Name: DemoScenario; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."DemoScenario" AS ENUM (
    'PORTAL',
    'REGISTRATION'
);


--
-- Name: DentalVisitRecency; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."DentalVisitRecency" AS ENUM (
    'WITHIN_6_MONTHS',
    'SIX_TO_TWELVE_MONTHS',
    'ONE_TO_TWO_YEARS',
    'OVER_TWO_YEARS',
    'UNSURE'
);


--
-- Name: HealthQuestionKey; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."HealthQuestionKey" AS ENUM (
    'DOCTOR_CARE',
    'SURGERY',
    'MEDICATION',
    'ALLERGIES',
    'CONDITIONS',
    'SMOKING',
    'ALCOHOL',
    'PREGNANCY',
    'LAST_VISIT',
    'BLEEDING_GUMS',
    'DENTAL_ANXIETY'
);


--
-- Name: MedicalCondition; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MedicalCondition" AS ENUM (
    'HIGH_BLOOD_PRESSURE',
    'DIABETES',
    'HEART_CONDITION',
    'ASTHMA',
    'BLEEDING_DISORDER',
    'HEPATITIS',
    'EPILEPSY',
    'THYROID_PROBLEM',
    'KIDNEY_DISEASE',
    'NONE'
);


--
-- Name: OnboardingStage; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OnboardingStage" AS ENUM (
    'ACCOUNT',
    'AGREEMENT',
    'HEALTH'
);


--
-- Name: OnboardingStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OnboardingStatus" AS ENUM (
    'ACCOUNT_CREATED',
    'AGREEMENT_ACCEPTED',
    'COMPLETED'
);


--
-- Name: PriceType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PriceType" AS ENUM (
    'FIXED',
    'FROM',
    'FREE',
    'QUOTE'
);


--
-- Name: ScheduleExceptionType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ScheduleExceptionType" AS ENUM (
    'BLOCKED',
    'AVAILABLE'
);


--
-- Name: ToothClinicalStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ToothClinicalStatus" AS ENUM (
    'HEALTHY',
    'FILLING',
    'WATCH',
    'CAVITY',
    'CROWN',
    'MISSING'
);


--
-- Name: clinical_preserve_completed_appointment(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.clinical_preserve_completed_appointment() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW.status <> 'COMPLETED' AND EXISTS (SELECT 1 FROM visit_summary WHERE "appointmentId" = NEW.id) THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'An appointment with a clinical summary must remain completed.';
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: clinical_validate_visit(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.clinical_validate_visit() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE ids text[]; v_id text; v visit_summary%ROWTYPE;
BEGIN
  IF TG_TABLE_NAME = 'visit_summary' THEN
    ids := ARRAY[CASE WHEN TG_OP <> 'INSERT' THEN OLD.id END, CASE WHEN TG_OP <> 'DELETE' THEN NEW.id END];
  ELSE
    ids := ARRAY[CASE WHEN TG_OP <> 'INSERT' THEN OLD."visitId" END, CASE WHEN TG_OP <> 'DELETE' THEN NEW."visitId" END];
  END IF;
  FOREACH v_id IN ARRAY ids LOOP
    SELECT * INTO v FROM visit_summary WHERE id = v_id;
    IF NOT FOUND THEN CONTINUE; END IF;
    IF NOT EXISTS (SELECT 1 FROM appointment WHERE id = v."appointmentId" AND status = 'COMPLETED')
      OR (SELECT coalesce(sum("amountMinor"),0) FROM clinical_treatment WHERE "visitId" = v.id) <> v."totalMinor"
      OR (SELECT coalesce(sum("amountMinor"),0) FROM clinical_payment WHERE "visitId" = v.id AND status = 'SETTLED') > v."totalMinor"
      OR EXISTS (SELECT 1 FROM clinical_payment WHERE "visitId" = v.id AND currency <> v.currency)
      OR NOT EXISTS (SELECT 1 FROM clinical_audit WHERE "visitId" = v.id AND version = v.version)
      OR EXISTS (SELECT 1 FROM clinical_receipt r JOIN clinical_payment p ON p.id = r."paymentId" WHERE r."visitId" = v.id AND (p.status <> 'SETTLED' OR r."amountMinor" <> p."amountMinor" OR r.currency <> p.currency OR r."issuedAt" < p."settledAt")) THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Clinical visit, audit and financial totals must be consistent.';
    END IF;
  END LOOP;
  RETURN NULL;
END;
$$;


--
-- Name: onboarding_preserve_agreement_version(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.onboarding_preserve_agreement_version() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF OLD."publishedAt" IS NOT NULL AND
    ROW(NEW.id, NEW."clinicId", NEW.version, NEW.title, NEW.content, NEW."contentHash", NEW."publishedAt", NEW."createdAt")
    IS DISTINCT FROM ROW(OLD.id, OLD."clinicId", OLD.version, OLD.title, OLD.content, OLD."contentHash", OLD."publishedAt", OLD."createdAt") THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Published agreement content is immutable.';
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: onboarding_unique_values(anyarray); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.onboarding_unique_values(items anyarray) RETURNS boolean
    LANGUAGE sql IMMUTABLE STRICT
    AS $$
  SELECT cardinality(items) = (SELECT count(DISTINCT item) FROM unnest(items) AS item);
$$;


--
-- Name: onboarding_validate_acceptance(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.onboarding_validate_acceptance() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE publication timestamptz;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT "publishedAt" INTO publication FROM "agreement_version"
      WHERE id = NEW."agreementVersionId" AND "clinicId" = NEW."clinicId" AND "isActive" FOR SHARE;
    IF publication IS NULL OR NEW."acceptedAt" < publication THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Agreement version must be published and active before acceptance.';
    END IF;
  ELSE
    IF ROW(NEW.id, NEW."patientId", NEW."clinicId", NEW."agreementVersionId", NEW."idempotencyKey", NEW."signedName", NEW."agreedToTerms", NEW."examinationConsent", NEW."reminderConsent", NEW."acceptedAt")
      IS DISTINCT FROM ROW(OLD.id, OLD."patientId", OLD."clinicId", OLD."agreementVersionId", OLD."idempotencyKey", OLD."signedName", OLD."agreedToTerms", OLD."examinationConsent", OLD."reminderConsent", OLD."acceptedAt") THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Signed acceptance fields are immutable.';
    END IF;
    IF OLD."withdrawnAt" IS NOT NULL AND ROW(NEW."withdrawnAt", NEW."withdrawalReason") IS DISTINCT FROM ROW(OLD."withdrawnAt", OLD."withdrawalReason") THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Consent withdrawal cannot be rewritten.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: validate_demo_workspace(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_demo_workspace() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "user" WHERE "id" = NEW."ownerUserId" AND "isDemo")
    OR EXISTS (SELECT 1 FROM "clinic" WHERE "id" = NEW."clinicId" AND "isDemoTemplate")
    OR (NEW."sessionId" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "session" WHERE "id" = NEW."sessionId" AND "userId" = NEW."ownerUserId"
    )) THEN
    RAISE EXCEPTION 'Invalid demo workspace binding' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW."ownerUserId" <> OLD."ownerUserId" OR NEW."clinicId" <> OLD."clinicId"
    OR NEW."sessionId" IS DISTINCT FROM OLD."sessionId" AND NEW."sessionId" IS NOT NULL) THEN
    RAISE EXCEPTION 'Demo workspace ownership is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account (
    id text NOT NULL,
    "accountId" text NOT NULL,
    "providerId" text NOT NULL,
    "userId" text NOT NULL,
    "accessToken" text,
    "refreshToken" text,
    "idToken" text,
    "accessTokenExpiresAt" timestamp(3) without time zone,
    "refreshTokenExpiresAt" timestamp(3) without time zone,
    scope text,
    password text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: agreement_acceptance; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agreement_acceptance (
    id text NOT NULL,
    "patientId" text NOT NULL,
    "clinicId" text NOT NULL,
    "agreementVersionId" text NOT NULL,
    "idempotencyKey" character varying(128) NOT NULL,
    "signedName" character varying(200) NOT NULL,
    "agreedToTerms" boolean NOT NULL,
    "examinationConsent" boolean NOT NULL,
    "reminderConsent" boolean DEFAULT false NOT NULL,
    "acceptedAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "withdrawnAt" timestamp(3) with time zone,
    "withdrawalReason" character varying(1000),
    CONSTRAINT agreement_acceptance_required_check CHECK (("agreedToTerms" AND "examinationConsent" AND (length(btrim(("signedName")::text)) >= 3) AND (length(btrim(("idempotencyKey")::text)) > 0) AND (("withdrawnAt" IS NULL) OR ("withdrawnAt" >= "acceptedAt")) AND (("withdrawnAt" IS NOT NULL) OR ("withdrawalReason" IS NULL))))
);


--
-- Name: agreement_version; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agreement_version (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    version character varying(64) NOT NULL,
    title text NOT NULL,
    content jsonb NOT NULL,
    "contentHash" character varying(64) NOT NULL,
    "publishedAt" timestamp(3) with time zone,
    "isActive" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT agreement_version_content_check CHECK (((length(btrim((version)::text)) > 0) AND (length(btrim(title)) > 0) AND (jsonb_typeof(content) = 'array'::text) AND (jsonb_array_length(content) > 0) AND (("contentHash")::text ~ '^[0-9a-f]{64}$'::text) AND ((NOT "isActive") OR ("publishedAt" IS NOT NULL))))
);


--
-- Name: appointment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointment (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "dentistId" text NOT NULL,
    "serviceId" text NOT NULL,
    reference text NOT NULL,
    "idempotencyKey" character varying(128) NOT NULL,
    "requestHash" character varying(64) NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    status public."AppointmentStatus" DEFAULT 'CONFIRMED'::public."AppointmentStatus" NOT NULL,
    "anyAvailableDentist" boolean DEFAULT false NOT NULL,
    "startsAt" timestamp(3) with time zone NOT NULL,
    "endsAt" timestamp(3) with time zone NOT NULL,
    "blockedStartsAt" timestamp(3) with time zone NOT NULL,
    "blockedEndsAt" timestamp(3) with time zone NOT NULL,
    "durationMinutes" integer NOT NULL,
    "bufferBeforeMinutes" integer DEFAULT 0 NOT NULL,
    "bufferAfterMinutes" integer DEFAULT 0 NOT NULL,
    "serviceName" text NOT NULL,
    "priceType" public."PriceType" NOT NULL,
    "estimatedCostMinor" integer,
    currency character varying(3) DEFAULT 'PHP'::character varying NOT NULL,
    notes character varying(2000),
    "emailReminder" boolean DEFAULT true NOT NULL,
    "smsReminder" boolean DEFAULT true NOT NULL,
    "cancelledAt" timestamp(3) with time zone,
    "cancellationReason" character varying(1000),
    "completedAt" timestamp(3) with time zone,
    "noShowAt" timestamp(3) with time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT appointment_price_check CHECK ((((currency)::text ~ '^[A-Z]{3}$'::text) AND ((("priceType" = ANY (ARRAY['FIXED'::public."PriceType", 'FROM'::public."PriceType"])) AND ("estimatedCostMinor" IS NOT NULL) AND ("estimatedCostMinor" >= 0)) OR (("priceType" = 'FREE'::public."PriceType") AND ("estimatedCostMinor" IS NOT NULL) AND ("estimatedCostMinor" = 0)) OR (("priceType" = 'QUOTE'::public."PriceType") AND ("estimatedCostMinor" IS NULL))))),
    CONSTRAINT appointment_snapshot_check CHECK ((("durationMinutes" > 0) AND ("bufferBeforeMinutes" >= 0) AND ("bufferAfterMinutes" >= 0) AND ("endsAt" = ("startsAt" + (("durationMinutes")::double precision * '00:01:00'::interval))) AND ("blockedStartsAt" = ("startsAt" - (("bufferBeforeMinutes")::double precision * '00:01:00'::interval))) AND ("blockedEndsAt" = ("endsAt" + (("bufferAfterMinutes")::double precision * '00:01:00'::interval))) AND (version >= 1) AND (length(btrim(("idempotencyKey")::text)) > 0) AND (("requestHash")::text ~ '^[0-9a-f]{64}$'::text))),
    CONSTRAINT appointment_status_timestamps_check CHECK ((((status = 'CONFIRMED'::public."AppointmentStatus") AND ("cancelledAt" IS NULL) AND ("completedAt" IS NULL) AND ("noShowAt" IS NULL)) OR ((status = 'CANCELLED'::public."AppointmentStatus") AND ("cancelledAt" IS NOT NULL) AND ("completedAt" IS NULL) AND ("noShowAt" IS NULL)) OR ((status = 'COMPLETED'::public."AppointmentStatus") AND ("completedAt" IS NOT NULL) AND ("cancelledAt" IS NULL) AND ("noShowAt" IS NULL)) OR ((status = 'NO_SHOW'::public."AppointmentStatus") AND ("noShowAt" IS NOT NULL) AND ("cancelledAt" IS NULL) AND ("completedAt" IS NULL))))
);


--
-- Name: appointment_event; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointment_event (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "appointmentId" text NOT NULL,
    "actorUserId" text,
    version integer NOT NULL,
    type public."AppointmentEventType" NOT NULL,
    "fromStatus" public."AppointmentStatus",
    "toStatus" public."AppointmentStatus" NOT NULL,
    "previousData" jsonb,
    "nextData" jsonb,
    reason character varying(1000),
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT appointment_event_transition_check CHECK ((((type = 'CREATED'::public."AppointmentEventType") AND (version = 1) AND ("fromStatus" IS NULL) AND ("toStatus" = 'CONFIRMED'::public."AppointmentStatus")) OR ((type = 'RESCHEDULED'::public."AppointmentEventType") AND (version > 1) AND ("fromStatus" IS NOT NULL) AND ("fromStatus" = 'CONFIRMED'::public."AppointmentStatus") AND ("toStatus" = 'CONFIRMED'::public."AppointmentStatus")) OR ((type = 'CANCELLED'::public."AppointmentEventType") AND (version > 1) AND ("fromStatus" IS NOT NULL) AND ("fromStatus" = 'CONFIRMED'::public."AppointmentStatus") AND ("toStatus" = 'CANCELLED'::public."AppointmentStatus")) OR ((type = 'COMPLETED'::public."AppointmentEventType") AND (version > 1) AND ("fromStatus" IS NOT NULL) AND ("fromStatus" = 'CONFIRMED'::public."AppointmentStatus") AND ("toStatus" = 'COMPLETED'::public."AppointmentStatus")) OR ((type = 'NO_SHOW'::public."AppointmentEventType") AND (version > 1) AND ("fromStatus" IS NOT NULL) AND ("fromStatus" = 'CONFIRMED'::public."AppointmentStatus") AND ("toStatus" = 'NO_SHOW'::public."AppointmentStatus"))))
);


--
-- Name: availability_rule; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.availability_rule (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "dentistId" text NOT NULL,
    "dayOfWeek" integer NOT NULL,
    "startMinute" integer NOT NULL,
    "endMinute" integer NOT NULL,
    "slotIntervalMinutes" integer DEFAULT 30 NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT availability_rule_bounds_check CHECK (((("dayOfWeek" >= 0) AND ("dayOfWeek" <= 6)) AND ("startMinute" >= 0) AND ("endMinute" <= 1440) AND ("startMinute" < "endMinute") AND (("slotIntervalMinutes" >= 1) AND ("slotIntervalMinutes" <= 1440))))
);


--
-- Name: clinic; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clinic (
    id text NOT NULL,
    slug text NOT NULL,
    name text NOT NULL,
    timezone text DEFAULT 'Asia/Manila'::text NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "cancellationNoticeMinutes" integer DEFAULT 1440 NOT NULL,
    "isDemoTemplate" boolean DEFAULT false NOT NULL,
    CONSTRAINT clinic_cancellation_notice_check CHECK (("cancellationNoticeMinutes" >= 0))
);


--
-- Name: clinical_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clinical_audit (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "visitId" text NOT NULL,
    version integer NOT NULL,
    action character varying(64) NOT NULL,
    "actorSource" character varying(200) NOT NULL,
    "recordedAt" timestamp(3) with time zone NOT NULL,
    CONSTRAINT clinical_audit_version_check CHECK (((version > 0) AND (length(btrim(("actorSource")::text)) > 0)))
);


--
-- Name: clinical_payment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clinical_payment (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "visitId" text NOT NULL,
    status public."ClinicalPaymentStatus" DEFAULT 'PENDING'::public."ClinicalPaymentStatus" NOT NULL,
    "amountMinor" integer NOT NULL,
    currency character varying(3) NOT NULL,
    method character varying(64) NOT NULL,
    "settledAt" timestamp(3) with time zone,
    "isSynthetic" boolean DEFAULT false NOT NULL,
    source character varying(200) NOT NULL,
    CONSTRAINT clinical_payment_values_check CHECK ((("amountMinor" > 0) AND ((currency)::text ~ '^[A-Z]{3}$'::text) AND (((status = 'SETTLED'::public."ClinicalPaymentStatus") AND ("settledAt" IS NOT NULL)) OR ((status <> 'SETTLED'::public."ClinicalPaymentStatus") AND ("settledAt" IS NULL)))))
);


--
-- Name: clinical_receipt; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clinical_receipt (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "visitId" text NOT NULL,
    "paymentId" text NOT NULL,
    number text NOT NULL,
    "amountMinor" integer NOT NULL,
    currency character varying(3) NOT NULL,
    "issuedAt" timestamp(3) with time zone NOT NULL,
    "isSynthetic" boolean DEFAULT false NOT NULL,
    source character varying(200) NOT NULL,
    CONSTRAINT clinical_receipt_values_check CHECK ((("amountMinor" > 0) AND ((currency)::text ~ '^[A-Z]{3}$'::text) AND (length(btrim(number)) > 0)))
);


--
-- Name: clinical_treatment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clinical_treatment (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "visitId" text NOT NULL,
    "toothRecordId" text,
    title text NOT NULL,
    description character varying(2000) NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    "unitPriceMinor" integer NOT NULL,
    "amountMinor" integer NOT NULL,
    CONSTRAINT clinical_treatment_amount_check CHECK (((quantity > 0) AND ("unitPriceMinor" >= 0) AND (("amountMinor")::bigint = ((quantity)::bigint * ("unitPriceMinor")::bigint))))
);


--
-- Name: demo_workspace; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.demo_workspace (
    id text NOT NULL,
    "ownerUserId" text NOT NULL,
    "sessionId" text,
    "clinicId" text NOT NULL,
    "expiresAt" timestamp(3) with time zone NOT NULL,
    "lastResetAt" timestamp(3) with time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    scenario public."DemoScenario" DEFAULT 'PORTAL'::public."DemoScenario" NOT NULL,
    CONSTRAINT demo_workspace_expiry_check CHECK (("expiresAt" > "createdAt"))
);


--
-- Name: dentist; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dentist (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    slug text NOT NULL,
    name text NOT NULL,
    "imageUrl" text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: dentist_service; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dentist_service (
    "clinicId" text NOT NULL,
    "dentistId" text NOT NULL,
    "serviceId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: emergency_contact; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.emergency_contact (
    id text NOT NULL,
    "patientId" text NOT NULL,
    "clinicId" text NOT NULL,
    name character varying(200) NOT NULL,
    relationship character varying(100) NOT NULL,
    phone character varying(40) NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT emergency_contact_nonempty_check CHECK (((length(btrim((name)::text)) > 0) AND (length(btrim((relationship)::text)) > 0) AND (length(btrim((phone)::text)) > 0)))
);


--
-- Name: health_profile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.health_profile (
    id text NOT NULL,
    "patientId" text NOT NULL,
    "clinicId" text NOT NULL,
    "underDoctorCare" boolean,
    "hadSurgery" boolean,
    "surgeryDetails" character varying(2000),
    "takesMedication" boolean,
    "medicationDetails" character varying(2000),
    allergies public."Allergy"[] DEFAULT ARRAY[]::public."Allergy"[],
    conditions public."MedicalCondition"[] DEFAULT ARRAY[]::public."MedicalCondition"[],
    "smokesOrVapes" boolean,
    "alcoholFrequency" public."AlcoholFrequency",
    "pregnantOrNursing" boolean,
    "lastDentalVisit" public."DentalVisitRecency",
    "bleedingGums" boolean,
    "dentalAnxiety" boolean,
    "skippedQuestions" public."HealthQuestionKey"[] DEFAULT ARRAY[]::public."HealthQuestionKey"[],
    "submittedAt" timestamp(3) with time zone,
    version integer DEFAULT 1 NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT health_profile_choices_check CHECK (((version > 0) AND (allergies IS NOT NULL) AND (array_position(allergies, NULL::public."Allergy") IS NULL) AND public.onboarding_unique_values(allergies) AND ((NOT ('NONE'::public."Allergy" = ANY (allergies))) OR (cardinality(allergies) = 1)) AND (conditions IS NOT NULL) AND (array_position(conditions, NULL::public."MedicalCondition") IS NULL) AND public.onboarding_unique_values(conditions) AND ((NOT ('NONE'::public."MedicalCondition" = ANY (conditions))) OR (cardinality(conditions) = 1)) AND ("skippedQuestions" IS NOT NULL) AND (array_position("skippedQuestions", NULL::public."HealthQuestionKey") IS NULL) AND public.onboarding_unique_values("skippedQuestions"))),
    CONSTRAINT health_profile_skips_check CHECK ((((NOT ('DOCTOR_CARE'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("underDoctorCare" IS NOT NULL))) AND ((NOT ('SURGERY'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("hadSurgery" IS NOT NULL))) AND ((NOT ('MEDICATION'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("takesMedication" IS NOT NULL))) AND ((NOT ('ALLERGIES'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT (cardinality(allergies) > 0))) AND ((NOT ('CONDITIONS'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT (cardinality(conditions) > 0))) AND ((NOT ('SMOKING'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("smokesOrVapes" IS NOT NULL))) AND ((NOT ('ALCOHOL'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("alcoholFrequency" IS NOT NULL))) AND ((NOT ('PREGNANCY'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("pregnantOrNursing" IS NOT NULL))) AND ((NOT ('LAST_VISIT'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("lastDentalVisit" IS NOT NULL))) AND ((NOT ('BLEEDING_GUMS'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("bleedingGums" IS NOT NULL))) AND ((NOT ('DENTAL_ANXIETY'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) OR (NOT ("dentalAnxiety" IS NOT NULL))))),
    CONSTRAINT health_profile_submission_check CHECK ((("submittedAt" IS NULL) OR ((("underDoctorCare" IS NOT NULL) OR ('DOCTOR_CARE'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND (("hadSurgery" IS NOT NULL) OR ('SURGERY'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND (("takesMedication" IS NOT NULL) OR ('MEDICATION'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND ((cardinality(allergies) > 0) OR ('ALLERGIES'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND ((cardinality(conditions) > 0) OR ('CONDITIONS'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND (("smokesOrVapes" IS NOT NULL) OR ('SMOKING'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND (("alcoholFrequency" IS NOT NULL) OR ('ALCOHOL'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND (("pregnantOrNursing" IS NOT NULL) OR ('PREGNANCY'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND (("lastDentalVisit" IS NOT NULL) OR ('LAST_VISIT'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND (("bleedingGums" IS NOT NULL) OR ('BLEEDING_GUMS'::public."HealthQuestionKey" = ANY ("skippedQuestions"))) AND (("dentalAnxiety" IS NOT NULL) OR ('DENTAL_ANXIETY'::public."HealthQuestionKey" = ANY ("skippedQuestions"))))))
);


--
-- Name: health_profile_change; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.health_profile_change (
    id text NOT NULL,
    "patientId" text NOT NULL,
    "clinicId" text NOT NULL,
    "actorUserId" text NOT NULL,
    version integer NOT NULL,
    "requestKey" uuid NOT NULL,
    "requestHash" character varying(64) NOT NULL,
    "changedFields" text[] NOT NULL,
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT health_profile_change_version_check CHECK ((version > 0))
);


--
-- Name: medical_file; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_file (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "visitId" text NOT NULL,
    label text NOT NULL,
    category character varying(64) NOT NULL,
    "mimeType" character varying(100) NOT NULL,
    "storageKey" text,
    "byteSize" integer,
    checksum character varying(64),
    "isSynthetic" boolean DEFAULT false NOT NULL,
    source character varying(200) NOT NULL,
    "recordedAt" timestamp(3) with time zone NOT NULL,
    CONSTRAINT medical_file_storage_check CHECK (((("storageKey" IS NULL) AND ("byteSize" IS NULL) AND (checksum IS NULL)) OR (("storageKey" IS NOT NULL) AND (length(btrim("storageKey")) > 0) AND ("storageKey" !~ '(^/|(^|/)\.\.(/|$)|^[a-zA-Z]+://'::text) AND ("byteSize" IS NOT NULL) AND ("byteSize" > 0) AND (checksum IS NOT NULL) AND ((checksum)::text ~ '^[0-9a-f]{64}$'::text))))
);


--
-- Name: onboarding_draft; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.onboarding_draft (
    id text NOT NULL,
    "userId" text NOT NULL,
    "clinicId" text NOT NULL,
    stage public."OnboardingStage" DEFAULT 'ACCOUNT'::public."OnboardingStage" NOT NULL,
    "schemaVersion" integer DEFAULT 1 NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    "accountData" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "agreementData" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "healthData" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT onboarding_draft_payload_check CHECK (((version > 0) AND ("schemaVersion" = 1) AND (jsonb_typeof("accountData") = 'object'::text) AND (("accountData" - ARRAY['firstName'::text, 'lastName'::text, 'dateOfBirth'::text, 'mobile'::text, 'email'::text]) = '{}'::jsonb) AND (jsonb_typeof("agreementData") = 'object'::text) AND (("agreementData" - ARRAY['agreementVersionId'::text, 'agreement'::text, 'examination'::text, 'reminders'::text, 'signature'::text]) = '{}'::jsonb) AND (jsonb_typeof("healthData") = 'object'::text) AND (("healthData" - ARRAY['underDoctorCare'::text, 'hadSurgery'::text, 'surgeryDetails'::text, 'takesMedication'::text, 'medicationDetails'::text, 'allergies'::text, 'conditions'::text, 'smokesOrVapes'::text, 'alcoholFrequency'::text, 'pregnantOrNursing'::text, 'lastDentalVisit'::text, 'bleedingGums'::text, 'dentalAnxiety'::text, 'skippedQuestions'::text]) = '{}'::jsonb)))
);


--
-- Name: patient; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patient (
    id text NOT NULL,
    "userId" text NOT NULL,
    "clinicId" text NOT NULL,
    "patientNumber" text NOT NULL,
    "firstName" text NOT NULL,
    "lastName" text NOT NULL,
    "dateOfBirth" date,
    mobile text,
    "onboardingStatus" public."OnboardingStatus" DEFAULT 'ACCOUNT_CREATED'::public."OnboardingStatus" NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: prescription; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.prescription (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "visitId" text NOT NULL,
    label text NOT NULL,
    instructions character varying(2000) NOT NULL,
    "issuedAt" timestamp(3) with time zone NOT NULL,
    "isSynthetic" boolean DEFAULT false NOT NULL,
    source character varying(200) NOT NULL
);


--
-- Name: schedule_exception; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schedule_exception (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "dentistId" text,
    type public."ScheduleExceptionType" DEFAULT 'BLOCKED'::public."ScheduleExceptionType" NOT NULL,
    "startsAt" timestamp(3) with time zone NOT NULL,
    "endsAt" timestamp(3) with time zone NOT NULL,
    reason character varying(1000),
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT schedule_exception_bounds_check CHECK ((("startsAt" < "endsAt") AND (("dentistId" IS NOT NULL) OR (type = 'BLOCKED'::public."ScheduleExceptionType"))))
);


--
-- Name: service; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.service (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    slug text NOT NULL,
    name text NOT NULL,
    description text,
    "iconKey" text,
    "durationMinutes" integer NOT NULL,
    "bufferBeforeMinutes" integer DEFAULT 0 NOT NULL,
    "bufferAfterMinutes" integer DEFAULT 0 NOT NULL,
    "priceType" public."PriceType" DEFAULT 'FIXED'::public."PriceType" NOT NULL,
    "priceMinor" integer,
    currency character varying(3) DEFAULT 'PHP'::character varying NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT service_duration_buffer_check CHECK ((("durationMinutes" > 0) AND ("bufferBeforeMinutes" >= 0) AND ("bufferAfterMinutes" >= 0))),
    CONSTRAINT service_price_check CHECK ((((currency)::text ~ '^[A-Z]{3}$'::text) AND ((("priceType" = ANY (ARRAY['FIXED'::public."PriceType", 'FROM'::public."PriceType"])) AND ("priceMinor" IS NOT NULL) AND ("priceMinor" >= 0)) OR (("priceType" = 'FREE'::public."PriceType") AND ("priceMinor" IS NOT NULL) AND ("priceMinor" = 0)) OR (("priceType" = 'QUOTE'::public."PriceType") AND ("priceMinor" IS NULL)))))
);


--
-- Name: session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session (
    id text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    token text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "ipAddress" text,
    "userAgent" text,
    "userId" text NOT NULL
);


--
-- Name: tooth_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tooth_history (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "toothRecordId" text NOT NULL,
    "visitId" text NOT NULL,
    status public."ToothClinicalStatus" NOT NULL,
    description character varying(2000) NOT NULL,
    "recordedAt" timestamp(3) with time zone NOT NULL
);


--
-- Name: tooth_record; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tooth_record (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    number integer NOT NULL,
    status public."ToothClinicalStatus" NOT NULL,
    note character varying(2000),
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT tooth_record_fdi_check CHECK (((((number / 10) >= 1) AND ((number / 10) <= 4)) AND (((number % 10) >= 1) AND ((number % 10) <= 8))))
);


--
-- Name: user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."user" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "emailVerified" boolean DEFAULT false NOT NULL,
    image text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "isDemo" boolean DEFAULT false NOT NULL
);


--
-- Name: verification; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification (
    id text NOT NULL,
    identifier text NOT NULL,
    value text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: visit_summary; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.visit_summary (
    id text NOT NULL,
    "clinicId" text NOT NULL,
    "patientId" text NOT NULL,
    "appointmentId" text NOT NULL,
    title text NOT NULL,
    description character varying(4000) NOT NULL,
    "dentistNote" character varying(4000) NOT NULL,
    aftercare jsonb NOT NULL,
    "occurredAt" timestamp(3) with time zone NOT NULL,
    currency character varying(3) NOT NULL,
    "totalMinor" integer NOT NULL,
    "isSynthetic" boolean DEFAULT false NOT NULL,
    source character varying(200) NOT NULL,
    "consentSource" character varying(200) NOT NULL,
    "consentVersion" character varying(64) NOT NULL,
    "authorName" character varying(200) NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT visit_summary_values_check CHECK (((version > 0) AND ("totalMinor" >= 0) AND ((currency)::text ~ '^[A-Z]{3}$'::text) AND (jsonb_typeof(aftercare) = 'array'::text) AND (length(btrim((source)::text)) > 0) AND (length(btrim(("consentSource")::text)) > 0) AND (length(btrim(("consentVersion")::text)) > 0)))
);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
3d7faa81-2f6b-4982-8c3c-642ecb9589ce	50410726e86306a587601939a4382a9951165531c49d151eda8d6649d9b1f324	2026-11-28 10:45:55.199941+07	20261128010000_identity_auth	\N	\N	2026-11-28 10:45:55.140959+07	1
2c3d0df9-23da-4467-a4fc-593b184171c8	4155b6b53bcdb5064d5bf9b7f599976f9d59c318f99d65c92b045d55c9a634ee	2026-11-28 11:05:47.34606+07	20261128020000_scheduling	\N	\N	2026-11-28 11:05:46.527913+07	1
ad2409c8-e729-4e78-9691-e1ce1a8839cb	0dd32d16db51be73ff9f77cb422379a39c9628aa5901e4b094fd0339a4c9f03b	2026-11-28 11:15:38.149534+07	20261128030000_onboarding_health	\N	\N	2026-11-28 11:15:38.053181+07	1
f68e6433-77f3-4db2-9e0f-fcd8244f274c	75ac30a49562a9b18f73d9595ad2abc7a26b85a25fd3784fbde07043a7b07685	2026-11-28 11:38:24.718805+07	20261128040000_demo_workspace	\N	\N	2026-11-28 11:38:24.133271+07	1
08aea04c-7e93-48b5-b2e3-c027b43964fc	7a2b61633b1753759e1bb5d349715f585481d2e7b6543173a5d4c839962cb8e0	2026-11-28 14:56:16.090967+07	20261128050000_demo_entry	\N	\N	2026-11-28 14:56:16.044684+07	1
d51f6cbc-54c0-4241-a405-d3c12572675a	b50564a60c552ab0395598f656439b33ca9f3d016950f013b4bb34615758e5c6	2026-11-30 10:28:37.320184+07	20261130010000_health_profile_changes	\N	\N	2026-11-30 10:28:37.208596+07	1
b5ddaf54-dfe6-4602-8f73-d759578fb52a	31a456fa51fd812be5d7b238f6f8f14d288c8b86ada83f555069cf972a9096c0	2026-11-30 10:39:21.166447+07	20261130020000_clinical_records	\N	\N	2026-11-30 10:39:20.798187+07	1
641a5055-223d-417a-9e9d-78753cc454e1	9b60e3e6db330b5406725a40f2f79b6595d2e47cb4f070b09aec916ca9f3bea5	2026-11-30 10:40:40.739637+07	20261130021000_clinical_file_metadata	\N	\N	2026-11-30 10:40:40.715174+07	1
\.


--
-- Data for Name: account; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.account (id, "accountId", "providerId", "userId", "accessToken", "refreshToken", "idToken", "accessTokenExpiresAt", "refreshTokenExpiresAt", scope, password, "createdAt", "updatedAt") FROM stdin;
seed-core-account-andrea	seed-core-user-andrea	credential	seed-core-user-andrea	\N	\N	\N	\N	\N	\N	4d8804a03281415e2045ae514985f37a:83867c4a1bb25ccfb7095fd311125967bfbb28879ce05c5939138dec47eda450b43420e8dd4bc75b73752bef751f9c4b830613129fab7c7ad649d283cc8381e9	2026-11-28 04:27:06.912	2026-11-28 04:27:06.912
seed-core-account-alex	seed-core-user-alex	credential	seed-core-user-alex	\N	\N	\N	\N	\N	\N	f8e875a611311b8cbe467a61a21ad30d:54bb02715ecad8ed8cd99140fea5d3e30d65d62de1ae8325a954990e5930ef0469f3d937b00dc84946a857cee0ac26f4b145822cca177d0ab367442400342858	2026-11-28 04:27:07.018	2026-11-28 04:27:07.018
seed-core-account-jamie	seed-core-user-jamie	credential	seed-core-user-jamie	\N	\N	\N	\N	\N	\N	a5391408eca43b5a45a10f1eb8583e89:149332aaf5373d5f8e3415f0bddbf8e4beeeef2ec0e629c456493d35d77996700ae63a3dfb1d606e550dcd503f6e4847a6a8836a471654148f1abaf38edae297	2026-11-28 04:27:07.098	2026-11-28 04:27:07.098
eb2ef4a7-da70-4dcd-974c-7030820261dd	e4a98465-93ad-4b72-846c-03ab2b71f7a2	credential	e4a98465-93ad-4b72-846c-03ab2b71f7a2	\N	\N	\N	\N	\N	\N	defc8bbb6df62f51a64200cb45e47360:f4efb47ddfa2f262de8f29fb2358acb4423dea678e32b4cb17d8ff2e1f5cf89f6cf7b1946e6bf27c0f5d5d2f7454024840bbca408cae0206deddafcd8aba8f83	2026-11-28 08:05:04.814	2026-11-28 08:05:04.814
ba8a3b49-73ea-4088-a56d-18d5c06aa16b	f6784f34-a9a4-4a5e-8484-8164647bc2ad	credential	f6784f34-a9a4-4a5e-8484-8164647bc2ad	\N	\N	\N	\N	\N	\N	1f54fa0f6b22ad1ecdec786daa7f526f:8979f542b6479793c997ffd55a4285fa11e24b2a7737d4003f65dd13630440993a41c65be3b44c904ca138a922aac72c8eefbd9108511ccbfa98fb61c3362426	2026-11-28 08:07:06.748	2026-11-28 08:07:06.748
e53978f2-75e5-4ba1-8abb-4c29a8053e82	2cd3ed7c-f829-4ecf-831b-b0e96c617917	credential	2cd3ed7c-f829-4ecf-831b-b0e96c617917	\N	\N	\N	\N	\N	\N	9d5798300d91482646df339c6553bd50:94852b844e0636ffabcb4bd417eb692ff0bcc8608cc2e278f94ff31bff3381fd55fa7172e034df449bbaf6d65c65b9a55797dd7c3f2a5675ea84318e8a5af31a	2026-11-30 03:51:02.837	2026-11-30 03:51:02.837
8ad82985-9d1d-45ec-994d-45a01625a911	063d5b1f-c3a0-487d-800f-468b3f9c0cde	credential	063d5b1f-c3a0-487d-800f-468b3f9c0cde	\N	\N	\N	\N	\N	\N	bdf8238038ee6b0997d783d04570c357:4144d93f57b74a1c6d137ae3d6b8ef9f125d8353ba19594b04738b81701e12044fc043f245d5ba17190e1156aa14b9d1eafe7bca430dda6267d32326221b212c	2026-11-30 03:51:04.125	2026-11-30 03:51:04.125
43ff96bd-02d9-4dff-8bdb-d6b11b6f02a0	26cb1233-09b8-4d5c-bf64-43dbdb718cec	credential	26cb1233-09b8-4d5c-bf64-43dbdb718cec	\N	\N	\N	\N	\N	\N	ac89d287d59cfeb59e6ff300ac3b3d66:5c4d66e6442966082c3cca9fae83a0f125e6bd5cd1448354cafb928a6d76d6e0ef252112a3f722ca75d45639238713edf16ff26bafc5f70dd26cb6ae1bc86eb4	2026-11-30 03:52:52.819	2026-11-30 03:52:52.819
98b7cc1b-1ac6-4104-aadf-78f4b89d7a66	9ba8192e-6e26-4f02-854e-595055bfad59	credential	9ba8192e-6e26-4f02-854e-595055bfad59	\N	\N	\N	\N	\N	\N	0aa0f0900c5a104038f11a49f68c9d47:2f31102e801e00ca54a2f3931883632491a11a31522509f6953d7b908bc143af1f07201cf626fc544e31e544f2b27c1f5507c42fcb5906fc29cc4b43a0ece247	2026-11-30 03:53:16.667	2026-11-30 03:53:16.667
d6cac974-c748-44bb-97f8-a7f437eab10f	4da6d8e1-1746-44c8-ac56-e8d3fc919476	credential	4da6d8e1-1746-44c8-ac56-e8d3fc919476	\N	\N	\N	\N	\N	\N	7b5eb645685a63221308c2e97df7eaad:c310ff775ac029a8e4cc8071b498729a96f09e15a9dde0dc47ebc8abb482b10250059d9636dd678c987538f56b31659ba91e28b31e8e155bfa0649a12dcd723a	2026-11-30 03:55:09.278	2026-11-30 03:55:09.278
ff5d0214-a3e8-4278-a626-dbac4b2a3bd3	8b3a046b-2f68-4016-9711-c634ad3899a9	credential	8b3a046b-2f68-4016-9711-c634ad3899a9	\N	\N	\N	\N	\N	\N	d8f1a2a545d7e8da4e20d35949d6c00a:52313ed02cea51c7bea6af1cc76421615219786566a5e8138a2c7852b7364329284d082ddc674f51c678e8b9e723f980a1596bef1a8d73ada2b63ef490a9b9aa	2026-11-28 08:26:24.613	2026-11-28 08:26:24.613
6234e01d-d39b-4511-a02f-5447bf54d395	d11c6b3a-08cf-4735-8740-766cfc8606d6	credential	d11c6b3a-08cf-4735-8740-766cfc8606d6	\N	\N	\N	\N	\N	\N	052fd0bbd283c714428bcca8a2381561:220c62af1a39db7ad1b403ff46c8f086faaaeff87b51cbf1ff7f703f12163cf4d87c6688de9c62fc5253398bfb084dbddea9ef682fb4671cecd7c3956f333c6b	2026-11-30 03:55:09.987	2026-11-30 03:55:09.987
edcea719-b118-42a2-a40f-7f5a0f0248e2	6b1af412-b7e7-43f0-aa80-423fe213a16c	credential	6b1af412-b7e7-43f0-aa80-423fe213a16c	\N	\N	\N	\N	\N	\N	ce4a700839c87d6fb22bb1ac8fe2c835:a61ea9f885056d2c8e4d58d58a9f7a1edca92672a29ef45c17d46807e5865d7c4467ee5a113a8dcab0a2441ad4d932805a204dbefa68932bf5060401715519b3	2026-11-30 03:58:23.556	2026-11-30 03:58:23.556
59b29e34-85ba-40bf-82aa-d0ef86729791	8f94cb85-5b54-4b5a-affc-d07300fef7c3	credential	8f94cb85-5b54-4b5a-affc-d07300fef7c3	\N	\N	\N	\N	\N	\N	7a0f302e88e1196cd663900a89b5f23c:58eff5a33fea677e4a2861658f7a70fc580c8b43dd2353a087381d450df49233290838be44b7aa4dccd0d45331cc0ff8632849a1d20f31be78c09104489b0841	2026-11-30 03:58:50.724	2026-11-30 03:58:50.724
36d630f8-2707-4f91-8e4f-eef57acc295f	c86c251f-b6fc-4e74-ad4d-70f7660376ed	credential	c86c251f-b6fc-4e74-ad4d-70f7660376ed	\N	\N	\N	\N	\N	\N	cb6b7491523f1c8faa21be6e9e5671ac:b4f46fe530c3db86cd18a0a5e93b2763a63d3257df0bcee4f8f7854b0300a4e89a3129de3cc79da04e72766e9946139d8d1be3f2f9506e76eaee57bfd36cab21	2026-11-30 02:44:26.044	2026-11-30 02:44:26.044
\.


--
-- Data for Name: agreement_acceptance; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.agreement_acceptance (id, "patientId", "clinicId", "agreementVersionId", "idempotencyKey", "signedName", "agreedToTerms", "examinationConsent", "reminderConsent", "acceptedAt", "withdrawnAt", "withdrawalReason") FROM stdin;
seed-core-acceptance-andrea	seed-core-patient-andrea	seed-core-clinic	seed-core-agreement-v1	seed-core-consent-andrea-v1	Andrea Reyes	t	t	t	2026-05-12 01:00:00+07	\N	\N
seed-core-acceptance-jamie	seed-core-patient-jamie	seed-core-clinic	seed-core-agreement-v1	seed-core-consent-jamie-v1	Jamie Demo	t	t	t	2026-11-21 01:00:00+07	\N	\N
70dccb92-d103-4797-b05d-908b141175c8	eb029376-3d1c-4fc8-ac2e-5148149da615	f244639d-8b8f-4f48-a548-611bb0acd4bf	f862f743-2399-4ee8-b01d-0863216f152f	seed-core-consent-andrea-v1	Andrea Reyes	t	t	t	2026-05-14 01:00:00+07	\N	\N
c50bcc73-eccd-4d29-869b-f2a8698d0a29	9c81aa17-a5ce-4bdd-b121-e656c85e8169	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	f2a212e4-bebc-400e-b60a-847fe40a3a99	seed-core-consent-andrea-v1	Andrea Reyes	t	t	t	2026-05-14 01:00:00+07	\N	\N
0ad47a94-120e-416d-ae5b-239dac408d25	0b548232-4ad6-4640-88be-2f87dc4ebc26	977d92e1-3eb3-4f76-852c-f188c3948894	4da8c73c-7e60-400b-bb27-3be0aa1e6643	seed-core-consent-andrea-v1	Andrea Reyes	t	t	t	2026-05-14 01:00:00+07	\N	\N
f380192b-28f5-4583-91b9-8f1a48293ae5	7a8508b9-e061-466c-97bd-05a17952a24e	e96c3675-a06f-421d-a863-2157ccfe4bdb	279f06fa-6d05-4367-b9dd-64e46514fbef	seed-core-consent-andrea-v1	Andrea Reyes	t	t	t	2026-05-12 01:00:00+07	\N	\N
3dbaa361-5902-4c77-adae-3e53ab6cd3cd	251d9214-735e-47f6-8e9c-04f104971cd1	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8d8e9921-7bc0-49d4-8b3e-6432decdb209	seed-core-consent-andrea-v1	Andrea Reyes	t	t	t	2026-05-12 01:00:00+07	\N	\N
ae5f53ec-22d0-4b85-94ad-77cdeb2c8e1f	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	83c255dd-b031-4b74-b159-8875d140728c	49cea42a-d935-4c81-9c4a-c61efd7d7de6	seed-core-consent-andrea-v1	Andrea Reyes	t	t	t	2026-05-14 01:00:00+07	\N	\N
fd4f5ba9-0847-487d-b379-072b25532a52	b7bab58b-9490-4962-a891-1981a7bb7464	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	ba2dccf3-9370-4c20-b25d-9f2735b04c84	seed-core-consent-andrea-v1	Andrea Reyes	t	t	t	2026-05-14 01:00:00+07	\N	\N
\.


--
-- Data for Name: agreement_version; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.agreement_version (id, "clinicId", version, title, content, "contentHash", "publishedAt", "isActive", "createdAt", "updatedAt") FROM stdin;
seed-core-agreement-v1	seed-core-clinic	demo-v1	Clinic agreement — synthetic demo	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-22 01:00:00+07	t	2026-11-28 04:27:07.234	2026-11-28 04:27:07.234
f2a212e4-bebc-400e-b60a-847fe40a3a99	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	demo-v1	Clinic agreement — synthetic demo	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-24 01:00:00+07	t	2026-11-30 03:53:18.871	2026-11-30 03:53:18.871
4da8c73c-7e60-400b-bb27-3be0aa1e6643	977d92e1-3eb3-4f76-852c-f188c3948894	demo-v1	Clinic agreement — synthetic demo	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-24 01:00:00+07	t	2026-11-30 03:58:33.78	2026-11-30 03:58:33.78
seed-registration-agreement-v1	seed-registration-clinic	demo-v1	Clinic agreement	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-22 01:00:00+07	t	2026-11-28 08:18:24.759	2026-11-28 08:18:24.759
279f06fa-6d05-4367-b9dd-64e46514fbef	e96c3675-a06f-421d-a863-2157ccfe4bdb	demo-v1	Clinic agreement — synthetic demo	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-22 01:00:00+07	t	2026-11-28 08:25:39.47	2026-11-28 08:25:39.47
8d8e9921-7bc0-49d4-8b3e-6432decdb209	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	demo-v1	Clinic agreement — synthetic demo	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-22 01:00:00+07	t	2026-11-28 08:26:59.167	2026-11-28 08:26:59.167
ba2dccf3-9370-4c20-b25d-9f2735b04c84	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	demo-v1	Clinic agreement — synthetic demo	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-24 01:00:00+07	t	2026-11-30 02:56:27.281	2026-11-30 02:56:27.281
f862f743-2399-4ee8-b01d-0863216f152f	f244639d-8b8f-4f48-a548-611bb0acd4bf	demo-v1	Clinic agreement — synthetic demo	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-24 01:00:00+07	t	2026-11-30 03:52:54.169	2026-11-30 03:52:54.169
49cea42a-d935-4c81-9c4a-c61efd7d7de6	83c255dd-b031-4b74-b159-8875d140728c	demo-v1	Clinic agreement — synthetic demo	[{"body": "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings.", "title": "1. Appointments and cancellations"}, {"body": "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting.", "title": "2. Consent to examination and treatment"}, {"body": "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time.", "title": "3. Privacy and your dental record"}]	48bf021f77d151e760d46ba02132c250c43f8ee30fc61372318304563c27b5c7	2026-04-24 01:00:00+07	t	2026-11-30 06:17:56.36	2026-11-30 06:17:56.36
\.


--
-- Data for Name: appointment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.appointment (id, "clinicId", "patientId", "dentistId", "serviceId", reference, "idempotencyKey", "requestHash", version, status, "anyAvailableDentist", "startsAt", "endsAt", "blockedStartsAt", "blockedEndsAt", "durationMinutes", "bufferBeforeMinutes", "bufferAfterMinutes", "serviceName", "priceType", "estimatedCostMinor", currency, notes, "emailReminder", "smsReminder", "cancelledAt", "cancellationReason", "completedAt", "noShowAt", "createdAt", "updatedAt") FROM stdin;
ab14a2f9-e26b-44c0-a5ff-8bd3ffce843a	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	ca3abc0b-69ef-4e7e-be8b-b9a142840960	e4f6bde1-3296-4043-bdb9-81b5d3bbeda7	DEMO-ab14a2f9-e26b-44c0-a5ff-8bd3ffce843a	seed-core-booking-upcoming-cleaning	1d32f9b681ea81413f3bee7b0ceaf21ed4f247f9ee6b8872e67d71379df5b7ce	1	CONFIRMED	t	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 03:53:18.921
b7c712ec-fc8c-4a64-8f9a-86ce6a03590d	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	ca3abc0b-69ef-4e7e-be8b-b9a142840960	de1cad64-3894-4930-80bd-7fb7650aba02	DEMO-b7c712ec-fc8c-4a64-8f9a-86ce6a03590d	seed-core-booking-past-filling	1ed107d693300649845346528b748a948ec5beff6238023bb7a54bb266eaf659	2	COMPLETED	f	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	60	0	0	Tooth filling	FROM	150000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-07-03 07:00:00+07	\N	2026-06-26 06:00:00	2026-11-30 03:53:18.968
seed-core-appointment-upcoming-cleaning	seed-core-clinic	seed-core-patient-andrea	seed-core-dentist-maria-santos	seed-core-service-cleaning	DEMO-UPCOMING-CLEANING	seed-core-booking-upcoming-cleaning	1d32f9b681ea81413f3bee7b0ceaf21ed4f247f9ee6b8872e67d71379df5b7ce	1	CONFIRMED	t	2026-12-10 02:30:00+07	2026-12-10 03:15:00+07	2026-12-10 02:30:00+07	2026-12-10 03:15:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-28 04:27:06.807	2026-11-28 04:27:07.295
seed-core-appointment-upcoming-checkup	seed-core-clinic	seed-core-patient-andrea	seed-core-dentist-paolo-lim	seed-core-service-checkup	DEMO-UPCOMING-CHECKUP	seed-core-booking-upcoming-checkup	2ee57d8fd3268250e5bbc1f8d4cefdda3fb5386b46ddd3329c1345afdc365a8c	1	CONFIRMED	f	2026-12-01 01:00:00+07	2026-12-01 01:30:00+07	2026-12-01 01:00:00+07	2026-12-01 01:30:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-28 04:27:06.807	2026-11-28 04:27:07.307
bc4d9464-1ef7-4872-990f-18b0d5096d2f	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	e4f6bde1-3296-4043-bdb9-81b5d3bbeda7	DEMO-bc4d9464-1ef7-4872-990f-18b0d5096d2f	seed-core-booking-past-cleaning	4c9ed29c25e4483a850ceb0d59437462ea43d6b16bb61126b3dcaecb334b1c45	2	COMPLETED	f	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-10-16 03:45:00+07	\N	2026-10-09 03:00:00	2026-11-30 03:53:18.976
seed-core-appointment-past-filling	seed-core-clinic	seed-core-patient-andrea	seed-core-dentist-maria-santos	seed-core-service-filling	DEMO-PAST-FILLING	seed-core-booking-past-filling	1ed107d693300649845346528b748a948ec5beff6238023bb7a54bb266eaf659	2	COMPLETED	f	2026-07-01 06:00:00+07	2026-07-01 07:00:00+07	2026-07-01 06:00:00+07	2026-07-01 07:00:00+07	60	0	0	Tooth filling	FROM	150000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-07-01 07:00:00+07	\N	2026-06-24 06:00:00	2026-11-28 04:27:07.318
76921d21-4880-4acb-9e2f-6f3837c268f3	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	a5418f32-5c96-4a61-8d4b-ecf5d2a8364c	DEMO-76921d21-4880-4acb-9e2f-6f3837c268f3	seed-core-booking-cancelled-whitening	599ef342e6d723532f9e3f47528823be570ca29e8e8c8e5571ff067c20d74c3b	2	CANCELLED	f	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	60	0	0	Whitening	FIXED	650000	PHP	Synthetic demo appointment	t	t	2026-09-01 08:00:00+07	Synthetic demo cancellation	\N	\N	2026-08-26 08:00:00	2026-11-30 03:53:18.986
seed-core-appointment-past-cleaning	seed-core-clinic	seed-core-patient-andrea	seed-core-dentist-paolo-lim	seed-core-service-cleaning	DEMO-PAST-CLEANING	seed-core-booking-past-cleaning	4c9ed29c25e4483a850ceb0d59437462ea43d6b16bb61126b3dcaecb334b1c45	2	COMPLETED	f	2026-10-14 03:00:00+07	2026-10-14 03:45:00+07	2026-10-14 03:00:00+07	2026-10-14 03:45:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-10-14 03:45:00+07	\N	2026-10-07 03:00:00	2026-11-28 04:27:07.328
5f1c0058-cae1-454a-b1d5-2e7d09a4479c	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	ca3abc0b-69ef-4e7e-be8b-b9a142840960	9b2e4a11-2a38-4a21-b754-5ad2ac9ae025	DEMO-5f1c0058-cae1-454a-b1d5-2e7d09a4479c	seed-core-booking-missed-checkup	c8e53c9633e91c95ffde46f35320ac97d2c212330ebe19a170421ea1ca9c8138	2	NO_SHOW	f	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	2026-11-16 02:00:00+07	2026-11-08 01:30:00	2026-11-30 03:53:18.993
seed-core-appointment-cancelled-whitening	seed-core-clinic	seed-core-patient-andrea	seed-core-dentist-paolo-lim	seed-core-service-whitening	DEMO-CANCELLED-WHITENING	seed-core-booking-cancelled-whitening	599ef342e6d723532f9e3f47528823be570ca29e8e8c8e5571ff067c20d74c3b	2	CANCELLED	f	2026-08-31 08:00:00+07	2026-08-31 09:00:00+07	2026-08-31 08:00:00+07	2026-08-31 09:00:00+07	60	0	0	Whitening	FIXED	650000	PHP	Synthetic demo appointment	t	t	2026-08-30 08:00:00+07	Synthetic demo cancellation	\N	\N	2026-08-24 08:00:00	2026-11-28 04:27:07.338
9f31b308-912e-4722-b201-65306bd5541e	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	9b2e4a11-2a38-4a21-b754-5ad2ac9ae025	DEMO-9f31b308-912e-4722-b201-65306bd5541e	seed-core-booking-upcoming-checkup	2ee57d8fd3268250e5bbc1f8d4cefdda3fb5386b46ddd3329c1345afdc365a8c	2	CANCELLED	f	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	2026-11-30 03:57:41.366+07	Feeling unwell	\N	\N	2026-11-30 04:27:06.807	2026-11-30 03:57:41.369
seed-core-appointment-missed-checkup	seed-core-clinic	seed-core-patient-andrea	seed-core-dentist-maria-santos	seed-core-service-checkup	DEMO-MISSED-CHECKUP	seed-core-booking-missed-checkup	c8e53c9633e91c95ffde46f35320ac97d2c212330ebe19a170421ea1ca9c8138	2	NO_SHOW	f	2026-11-13 01:30:00+07	2026-11-13 02:00:00+07	2026-11-13 01:30:00+07	2026-11-13 02:00:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	2026-11-13 02:00:00+07	2026-11-06 01:30:00	2026-11-28 04:27:07.348
9e961699-5217-4447-8806-f8f20a0e7792	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	448f0afc-57c0-4e35-a296-5d0cddab7a5d	394bfb3e-d475-47b8-9e57-976e44f71d53	DEMO-9e961699-5217-4447-8806-f8f20a0e7792	seed-core-booking-upcoming-cleaning	1d32f9b681ea81413f3bee7b0ceaf21ed4f247f9ee6b8872e67d71379df5b7ce	1	CONFIRMED	t	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 03:58:33.804
6daa42de-d508-4a09-9de5-0de03dabfdca	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	1545aad5-9437-4cb4-bb5f-5e700cd69abc	DEMO-6daa42de-d508-4a09-9de5-0de03dabfdca	seed-core-booking-upcoming-checkup	2ee57d8fd3268250e5bbc1f8d4cefdda3fb5386b46ddd3329c1345afdc365a8c	1	CONFIRMED	f	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 03:58:33.812
f890f52f-f423-4ba7-bc46-41cdc0fc08bb	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	448f0afc-57c0-4e35-a296-5d0cddab7a5d	5c032645-ce7a-408a-a629-4cac8223bb89	DEMO-f890f52f-f423-4ba7-bc46-41cdc0fc08bb	seed-core-booking-past-filling	1ed107d693300649845346528b748a948ec5beff6238023bb7a54bb266eaf659	2	COMPLETED	f	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	60	0	0	Tooth filling	FROM	150000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-07-03 07:00:00+07	\N	2026-06-26 06:00:00	2026-11-30 03:58:33.816
05b044f7-5e52-4e11-baca-54bfb2448048	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	394bfb3e-d475-47b8-9e57-976e44f71d53	DEMO-05b044f7-5e52-4e11-baca-54bfb2448048	seed-core-booking-past-cleaning	4c9ed29c25e4483a850ceb0d59437462ea43d6b16bb61126b3dcaecb334b1c45	2	COMPLETED	f	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-10-16 03:45:00+07	\N	2026-10-09 03:00:00	2026-11-30 03:58:33.821
c001bf62-73e4-43bc-a0b4-d061cd25f094	e96c3675-a06f-421d-a863-2157ccfe4bdb	7a8508b9-e061-466c-97bd-05a17952a24e	e9593642-d27e-4927-a58d-0024c0d774e7	0c41084f-2e5c-4f4f-92b3-6884329648bc	DEMO-c001bf62-73e4-43bc-a0b4-d061cd25f094	seed-core-booking-upcoming-cleaning	1d32f9b681ea81413f3bee7b0ceaf21ed4f247f9ee6b8872e67d71379df5b7ce	1	CONFIRMED	t	2026-12-10 02:30:00+07	2026-12-10 03:15:00+07	2026-12-10 02:30:00+07	2026-12-10 03:15:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-28 04:27:06.807	2026-11-28 08:25:39.486
ba7cd6a5-b1a7-48a0-a938-f66f2bad79f7	e96c3675-a06f-421d-a863-2157ccfe4bdb	7a8508b9-e061-466c-97bd-05a17952a24e	ce0eda0c-44d3-4db3-b32f-91153205b7a4	4400bd08-8fa2-4013-bc4f-20274f98daf0	DEMO-ba7cd6a5-b1a7-48a0-a938-f66f2bad79f7	seed-core-booking-upcoming-checkup	2ee57d8fd3268250e5bbc1f8d4cefdda3fb5386b46ddd3329c1345afdc365a8c	1	CONFIRMED	f	2026-12-01 01:00:00+07	2026-12-01 01:30:00+07	2026-12-01 01:00:00+07	2026-12-01 01:30:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-28 04:27:06.807	2026-11-28 08:25:39.491
c457466e-58ab-41f1-a0dc-03ddfb8a69f8	e96c3675-a06f-421d-a863-2157ccfe4bdb	7a8508b9-e061-466c-97bd-05a17952a24e	e9593642-d27e-4927-a58d-0024c0d774e7	c9ab6ccb-67b0-4447-a628-c04f1c02adb6	DEMO-c457466e-58ab-41f1-a0dc-03ddfb8a69f8	seed-core-booking-past-filling	1ed107d693300649845346528b748a948ec5beff6238023bb7a54bb266eaf659	2	COMPLETED	f	2026-07-01 06:00:00+07	2026-07-01 07:00:00+07	2026-07-01 06:00:00+07	2026-07-01 07:00:00+07	60	0	0	Tooth filling	FROM	150000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-07-01 07:00:00+07	\N	2026-06-24 06:00:00	2026-11-28 08:25:39.494
4312a9fc-6f6a-473e-9b03-9fd5913c652b	e96c3675-a06f-421d-a863-2157ccfe4bdb	7a8508b9-e061-466c-97bd-05a17952a24e	ce0eda0c-44d3-4db3-b32f-91153205b7a4	0c41084f-2e5c-4f4f-92b3-6884329648bc	DEMO-4312a9fc-6f6a-473e-9b03-9fd5913c652b	seed-core-booking-past-cleaning	4c9ed29c25e4483a850ceb0d59437462ea43d6b16bb61126b3dcaecb334b1c45	2	COMPLETED	f	2026-10-14 03:00:00+07	2026-10-14 03:45:00+07	2026-10-14 03:00:00+07	2026-10-14 03:45:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-10-14 03:45:00+07	\N	2026-10-07 03:00:00	2026-11-28 08:25:39.498
0d70d30e-f916-4cd5-a79a-590e5f99eb8b	e96c3675-a06f-421d-a863-2157ccfe4bdb	7a8508b9-e061-466c-97bd-05a17952a24e	ce0eda0c-44d3-4db3-b32f-91153205b7a4	03e00237-c6f6-4ba8-bf14-e950b218f6db	DEMO-0d70d30e-f916-4cd5-a79a-590e5f99eb8b	seed-core-booking-cancelled-whitening	599ef342e6d723532f9e3f47528823be570ca29e8e8c8e5571ff067c20d74c3b	2	CANCELLED	f	2026-08-31 08:00:00+07	2026-08-31 09:00:00+07	2026-08-31 08:00:00+07	2026-08-31 09:00:00+07	60	0	0	Whitening	FIXED	650000	PHP	Synthetic demo appointment	t	t	2026-08-30 08:00:00+07	Synthetic demo cancellation	\N	\N	2026-08-24 08:00:00	2026-11-28 08:25:39.502
0d24d524-e455-4b95-b0b1-c0cda6d821ba	e96c3675-a06f-421d-a863-2157ccfe4bdb	7a8508b9-e061-466c-97bd-05a17952a24e	e9593642-d27e-4927-a58d-0024c0d774e7	4400bd08-8fa2-4013-bc4f-20274f98daf0	DEMO-0d24d524-e455-4b95-b0b1-c0cda6d821ba	seed-core-booking-missed-checkup	c8e53c9633e91c95ffde46f35320ac97d2c212330ebe19a170421ea1ca9c8138	2	NO_SHOW	f	2026-11-13 01:30:00+07	2026-11-13 02:00:00+07	2026-11-13 01:30:00+07	2026-11-13 02:00:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	2026-11-13 02:00:00+07	2026-11-06 01:30:00	2026-11-28 08:25:39.505
790e0115-0384-4f5e-86d3-988de310448c	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	251d9214-735e-47f6-8e9c-04f104971cd1	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	8846a71a-15a4-4a50-bef7-a524de434ff4	DEMO-790e0115-0384-4f5e-86d3-988de310448c	seed-core-booking-upcoming-cleaning	1d32f9b681ea81413f3bee7b0ceaf21ed4f247f9ee6b8872e67d71379df5b7ce	1	CONFIRMED	t	2026-12-10 02:30:00+07	2026-12-10 03:15:00+07	2026-12-10 02:30:00+07	2026-12-10 03:15:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-28 04:27:06.807	2026-11-28 08:26:59.196
99708183-f4bb-4348-87df-7bf436765df4	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	251d9214-735e-47f6-8e9c-04f104971cd1	62925397-782e-449d-83a4-97abc5d3dbfd	05ca13dc-1356-45c7-b80c-0e57fad1273f	DEMO-99708183-f4bb-4348-87df-7bf436765df4	seed-core-booking-upcoming-checkup	2ee57d8fd3268250e5bbc1f8d4cefdda3fb5386b46ddd3329c1345afdc365a8c	1	CONFIRMED	f	2026-12-01 01:00:00+07	2026-12-01 01:30:00+07	2026-12-01 01:00:00+07	2026-12-01 01:30:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-28 04:27:06.807	2026-11-28 08:26:59.204
ac8acb73-1f20-4ad0-b8fd-fea8618136c4	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	251d9214-735e-47f6-8e9c-04f104971cd1	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	4efcf5dc-5ffd-47ee-8cea-49cf2349ce4c	DEMO-ac8acb73-1f20-4ad0-b8fd-fea8618136c4	seed-core-booking-past-filling	1ed107d693300649845346528b748a948ec5beff6238023bb7a54bb266eaf659	2	COMPLETED	f	2026-07-01 06:00:00+07	2026-07-01 07:00:00+07	2026-07-01 06:00:00+07	2026-07-01 07:00:00+07	60	0	0	Tooth filling	FROM	150000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-07-01 07:00:00+07	\N	2026-06-24 06:00:00	2026-11-28 08:26:59.211
d7c2df86-840f-4940-89ee-b9cf7c55e82f	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	251d9214-735e-47f6-8e9c-04f104971cd1	62925397-782e-449d-83a4-97abc5d3dbfd	8846a71a-15a4-4a50-bef7-a524de434ff4	DEMO-d7c2df86-840f-4940-89ee-b9cf7c55e82f	seed-core-booking-past-cleaning	4c9ed29c25e4483a850ceb0d59437462ea43d6b16bb61126b3dcaecb334b1c45	2	COMPLETED	f	2026-10-14 03:00:00+07	2026-10-14 03:45:00+07	2026-10-14 03:00:00+07	2026-10-14 03:45:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-10-14 03:45:00+07	\N	2026-10-07 03:00:00	2026-11-28 08:26:59.218
d2deb6b8-8a34-48c0-bca9-bd11b65b1da0	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	251d9214-735e-47f6-8e9c-04f104971cd1	62925397-782e-449d-83a4-97abc5d3dbfd	f9353a97-975a-434f-b3dd-9a90b7655aa4	DEMO-d2deb6b8-8a34-48c0-bca9-bd11b65b1da0	seed-core-booking-cancelled-whitening	599ef342e6d723532f9e3f47528823be570ca29e8e8c8e5571ff067c20d74c3b	2	CANCELLED	f	2026-08-31 08:00:00+07	2026-08-31 09:00:00+07	2026-08-31 08:00:00+07	2026-08-31 09:00:00+07	60	0	0	Whitening	FIXED	650000	PHP	Synthetic demo appointment	t	t	2026-08-30 08:00:00+07	Synthetic demo cancellation	\N	\N	2026-08-24 08:00:00	2026-11-28 08:26:59.225
085631b4-2367-44f3-8869-17a2c343f6f1	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	251d9214-735e-47f6-8e9c-04f104971cd1	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	05ca13dc-1356-45c7-b80c-0e57fad1273f	DEMO-085631b4-2367-44f3-8869-17a2c343f6f1	seed-core-booking-missed-checkup	c8e53c9633e91c95ffde46f35320ac97d2c212330ebe19a170421ea1ca9c8138	2	NO_SHOW	f	2026-11-13 01:30:00+07	2026-11-13 02:00:00+07	2026-11-13 01:30:00+07	2026-11-13 02:00:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	2026-11-13 02:00:00+07	2026-11-06 01:30:00	2026-11-28 08:26:59.231
4115a98b-177a-4d46-b18b-6842a93f9001	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	8c82c766-6833-4668-921a-b9297d95629f	DEMO-4115a98b-177a-4d46-b18b-6842a93f9001	seed-core-booking-cancelled-whitening	599ef342e6d723532f9e3f47528823be570ca29e8e8c8e5571ff067c20d74c3b	2	CANCELLED	f	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	60	0	0	Whitening	FIXED	650000	PHP	Synthetic demo appointment	t	t	2026-09-01 08:00:00+07	Synthetic demo cancellation	\N	\N	2026-08-26 08:00:00	2026-11-30 03:58:33.824
11f96cc5-a116-42e3-ab48-efee5e10bcd9	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	448f0afc-57c0-4e35-a296-5d0cddab7a5d	1545aad5-9437-4cb4-bb5f-5e700cd69abc	DEMO-11f96cc5-a116-42e3-ab48-efee5e10bcd9	seed-core-booking-missed-checkup	c8e53c9633e91c95ffde46f35320ac97d2c212330ebe19a170421ea1ca9c8138	2	NO_SHOW	f	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	2026-11-16 02:00:00+07	2026-11-08 01:30:00	2026-11-30 03:58:33.829
6be56829-2558-4046-9b19-c5041857a0e4	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	4c740658-92ac-4ea9-add3-367fbf51e56d	76e2e681-f795-4927-be49-7b3bbeb59375	DEMO-6be56829-2558-4046-9b19-c5041857a0e4	seed-core-booking-past-cleaning	4c9ed29c25e4483a850ceb0d59437462ea43d6b16bb61126b3dcaecb334b1c45	2	COMPLETED	f	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-10-16 03:45:00+07	\N	2026-10-09 03:00:00	2026-11-30 06:17:56.458
bd2fd52c-b0f6-41e9-bb06-e4e8ece5d4b9	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	4c740658-92ac-4ea9-add3-367fbf51e56d	e183abba-e1a7-49ea-b197-493282c5ed6e	DEMO-bd2fd52c-b0f6-41e9-bb06-e4e8ece5d4b9	seed-core-booking-cancelled-whitening	599ef342e6d723532f9e3f47528823be570ca29e8e8c8e5571ff067c20d74c3b	2	CANCELLED	f	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	60	0	0	Whitening	FIXED	650000	PHP	Synthetic demo appointment	t	t	2026-09-01 08:00:00+07	Synthetic demo cancellation	\N	\N	2026-08-26 08:00:00	2026-11-30 06:17:56.465
650514ee-ee3f-44ca-b852-2471aad629e9	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	641faa2a-95c5-461c-96cd-095c6e6b6227	ca3d7df1-6060-4979-a8bb-a026ddb0708c	DEMO-650514ee-ee3f-44ca-b852-2471aad629e9	seed-core-booking-missed-checkup	c8e53c9633e91c95ffde46f35320ac97d2c212330ebe19a170421ea1ca9c8138	2	NO_SHOW	f	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	2026-11-16 02:00:00+07	2026-11-08 01:30:00	2026-11-30 06:17:56.47
6b500823-8d92-435b-aff6-3257f2d31b12	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	221ce709-e6ab-4bee-8ce7-4c47680166d6	671734f2-8316-46dc-b109-9f3a46b65da6	DEMO-6b500823-8d92-435b-aff6-3257f2d31b12	seed-core-booking-upcoming-cleaning	1d32f9b681ea81413f3bee7b0ceaf21ed4f247f9ee6b8872e67d71379df5b7ce	1	CONFIRMED	t	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 03:52:54.192
a439a2bd-3ad8-4f93-8b71-2d66fe825eee	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	00fb3b00-06bd-4b65-98a1-9fbe9d2b5416	DEMO-a439a2bd-3ad8-4f93-8b71-2d66fe825eee	seed-core-booking-upcoming-checkup	2ee57d8fd3268250e5bbc1f8d4cefdda3fb5386b46ddd3329c1345afdc365a8c	1	CONFIRMED	f	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 03:52:54.201
860831a3-ebd9-413f-9965-ab37976af2fc	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	221ce709-e6ab-4bee-8ce7-4c47680166d6	9d87f5cb-5212-4787-9094-7d21fdbd90e6	DEMO-860831a3-ebd9-413f-9965-ab37976af2fc	seed-core-booking-past-filling	1ed107d693300649845346528b748a948ec5beff6238023bb7a54bb266eaf659	2	COMPLETED	f	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	60	0	0	Tooth filling	FROM	150000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-07-03 07:00:00+07	\N	2026-06-26 06:00:00	2026-11-30 03:52:54.206
10b82ddb-47e2-4726-adae-d5779d04d8ba	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	671734f2-8316-46dc-b109-9f3a46b65da6	DEMO-10b82ddb-47e2-4726-adae-d5779d04d8ba	seed-core-booking-past-cleaning	4c9ed29c25e4483a850ceb0d59437462ea43d6b16bb61126b3dcaecb334b1c45	2	COMPLETED	f	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-10-16 03:45:00+07	\N	2026-10-09 03:00:00	2026-11-30 03:52:54.212
40643b13-2446-4db4-be3a-4b2e94bbf67b	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	b7bab58b-9490-4962-a891-1981a7bb7464	0cba1de1-055e-41c0-9d41-b8dd3042e9df	038a1171-a6ee-4d63-a51c-b5bd0c6d3f71	DEMO-40643b13-2446-4db4-be3a-4b2e94bbf67b	seed-core-booking-upcoming-cleaning	1d32f9b681ea81413f3bee7b0ceaf21ed4f247f9ee6b8872e67d71379df5b7ce	1	CONFIRMED	t	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 02:56:27.308
5a897818-f101-4ee6-900e-b500925752bd	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	b7bab58b-9490-4962-a891-1981a7bb7464	4c5fc761-9518-4af0-b933-426e17f56073	882a2931-aa29-410d-87b3-fb368bc616b1	DEMO-5a897818-f101-4ee6-900e-b500925752bd	seed-core-booking-upcoming-checkup	2ee57d8fd3268250e5bbc1f8d4cefdda3fb5386b46ddd3329c1345afdc365a8c	1	CONFIRMED	f	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 02:56:27.32
215a2e13-c1b0-4240-89d5-adef63f7056f	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	b7bab58b-9490-4962-a891-1981a7bb7464	0cba1de1-055e-41c0-9d41-b8dd3042e9df	d00c75ac-0b9a-4a83-a7f7-8afcf1532471	DEMO-215a2e13-c1b0-4240-89d5-adef63f7056f	seed-core-booking-past-filling	1ed107d693300649845346528b748a948ec5beff6238023bb7a54bb266eaf659	2	COMPLETED	f	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	60	0	0	Tooth filling	FROM	150000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-07-03 07:00:00+07	\N	2026-06-26 06:00:00	2026-11-30 02:56:27.325
12bcba74-8fd4-42a3-8b40-bb673a7c7084	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	b7bab58b-9490-4962-a891-1981a7bb7464	4c5fc761-9518-4af0-b933-426e17f56073	038a1171-a6ee-4d63-a51c-b5bd0c6d3f71	DEMO-12bcba74-8fd4-42a3-8b40-bb673a7c7084	seed-core-booking-past-cleaning	4c9ed29c25e4483a850ceb0d59437462ea43d6b16bb61126b3dcaecb334b1c45	2	COMPLETED	f	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	2026-10-16 03:00:00+07	2026-10-16 03:45:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-10-16 03:45:00+07	\N	2026-10-09 03:00:00	2026-11-30 02:56:27.329
e3a7695e-0797-453c-96c1-a8af4e6e97cd	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	b7bab58b-9490-4962-a891-1981a7bb7464	4c5fc761-9518-4af0-b933-426e17f56073	24dbbaf6-a71a-4c0d-bb68-dc020f238554	DEMO-e3a7695e-0797-453c-96c1-a8af4e6e97cd	seed-core-booking-cancelled-whitening	599ef342e6d723532f9e3f47528823be570ca29e8e8c8e5571ff067c20d74c3b	2	CANCELLED	f	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	60	0	0	Whitening	FIXED	650000	PHP	Synthetic demo appointment	t	t	2026-09-01 08:00:00+07	Synthetic demo cancellation	\N	\N	2026-08-26 08:00:00	2026-11-30 02:56:27.334
9e4d5b11-c2db-4bf4-b34f-3d7dec87d137	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	b7bab58b-9490-4962-a891-1981a7bb7464	0cba1de1-055e-41c0-9d41-b8dd3042e9df	882a2931-aa29-410d-87b3-fb368bc616b1	DEMO-9e4d5b11-c2db-4bf4-b34f-3d7dec87d137	seed-core-booking-missed-checkup	c8e53c9633e91c95ffde46f35320ac97d2c212330ebe19a170421ea1ca9c8138	2	NO_SHOW	f	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	2026-11-16 02:00:00+07	2026-11-08 01:30:00	2026-11-30 02:56:27.338
6e48cea1-dd3d-4ebe-b9d1-a6a636e38167	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	8f304321-ae37-401a-87be-f574c39a1226	DEMO-6e48cea1-dd3d-4ebe-b9d1-a6a636e38167	seed-core-booking-cancelled-whitening	599ef342e6d723532f9e3f47528823be570ca29e8e8c8e5571ff067c20d74c3b	2	CANCELLED	f	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	2026-09-02 08:00:00+07	2026-09-02 09:00:00+07	60	0	0	Whitening	FIXED	650000	PHP	Synthetic demo appointment	t	t	2026-09-01 08:00:00+07	Synthetic demo cancellation	\N	\N	2026-08-26 08:00:00	2026-11-30 03:52:54.217
1992f1a4-ed38-4c0d-a399-709e33d81f4f	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	221ce709-e6ab-4bee-8ce7-4c47680166d6	00fb3b00-06bd-4b65-98a1-9fbe9d2b5416	DEMO-1992f1a4-ed38-4c0d-a399-709e33d81f4f	seed-core-booking-missed-checkup	c8e53c9633e91c95ffde46f35320ac97d2c212330ebe19a170421ea1ca9c8138	2	NO_SHOW	f	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	2026-11-16 01:30:00+07	2026-11-16 02:00:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	2026-11-16 02:00:00+07	2026-11-08 01:30:00	2026-11-30 03:52:54.223
cmx2qlr410002k6icbi8sitsj	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	ca3abc0b-69ef-4e7e-be8b-b9a142840960	8d09dd54-42e1-4708-8b0a-5c4d28774950	TT-2DB0FBAB-DD43-4486-872B-508C4BEA3538	274c36a1-5579-4130-84c6-2d31cbdf7e66	c6530b0778e6d6963f78a6b190d0bf0cb136bd3342436b016a7995cb2d0effd6	1	CONFIRMED	t	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	30	0	0	Braces consultation	FREE	0	PHP	\N	t	t	\N	\N	\N	\N	2026-11-30 03:57:24.481	2026-11-30 03:57:24.481
b1063c4a-96ce-4271-aee6-642b89ced71b	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	641faa2a-95c5-461c-96cd-095c6e6b6227	76e2e681-f795-4927-be49-7b3bbeb59375	DEMO-b1063c4a-96ce-4271-aee6-642b89ced71b	seed-core-booking-upcoming-cleaning	1d32f9b681ea81413f3bee7b0ceaf21ed4f247f9ee6b8872e67d71379df5b7ce	1	CONFIRMED	t	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	2026-12-12 02:30:00+07	2026-12-12 03:15:00+07	45	0	0	Cleaning & polish	FROM	120000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 06:17:56.43
25d173e0-ae6c-41e2-9174-4632054e6e34	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	4c740658-92ac-4ea9-add3-367fbf51e56d	ca3d7df1-6060-4979-a8bb-a026ddb0708c	DEMO-25d173e0-ae6c-41e2-9174-4632054e6e34	seed-core-booking-upcoming-checkup	2ee57d8fd3268250e5bbc1f8d4cefdda3fb5386b46ddd3329c1345afdc365a8c	1	CONFIRMED	f	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	2026-12-03 01:00:00+07	2026-12-03 01:30:00+07	30	0	0	Check-up & consultation	FIXED	80000	PHP	Synthetic demo appointment	t	t	\N	\N	\N	\N	2026-11-30 04:27:06.807	2026-11-30 06:17:56.444
51f926b0-2bd4-447f-a320-08158205f3e2	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	641faa2a-95c5-461c-96cd-095c6e6b6227	827bcd93-d3b7-4b0d-b1f2-618da2248f2f	DEMO-51f926b0-2bd4-447f-a320-08158205f3e2	seed-core-booking-past-filling	1ed107d693300649845346528b748a948ec5beff6238023bb7a54bb266eaf659	2	COMPLETED	f	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	2026-07-03 06:00:00+07	2026-07-03 07:00:00+07	60	0	0	Tooth filling	FROM	150000	PHP	Synthetic demo appointment	t	t	\N	\N	2026-07-03 07:00:00+07	\N	2026-06-26 06:00:00	2026-11-30 06:17:56.452
\.


--
-- Data for Name: appointment_event; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.appointment_event (id, "clinicId", "appointmentId", "actorUserId", version, type, "fromStatus", "toStatus", "previousData", "nextData", reason, "createdAt") FROM stdin;
cmx2qlr470003k6icg83569ci	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	cmx2qlr410002k6icbi8sitsj	9ba8192e-6e26-4f02-854e-595055bfad59	1	CREATED	\N	CONFIRMED	\N	{"endsAt": "2026-12-03T01:30:00.000Z", "currency": "PHP", "startsAt": "2026-12-03T01:00:00.000Z", "dentistId": "ca3abc0b-69ef-4e7e-be8b-b9a142840960", "serviceId": "8d09dd54-42e1-4708-8b0a-5c4d28774950", "priceMinor": 0}	\N	2026-11-30 03:57:24.481+07
51741d67-941f-4057-8e3e-1303a1789ce2	83c255dd-b031-4b74-b159-8875d140728c	b1063c4a-96ce-4271-aee6-642b89ced71b	8f94cb85-5b54-4b5a-affc-d07300fef7c3	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
026f46b7-a0f8-4071-a531-36a2c7447019	83c255dd-b031-4b74-b159-8875d140728c	25d173e0-ae6c-41e2-9174-4632054e6e34	8f94cb85-5b54-4b5a-affc-d07300fef7c3	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
c87691dc-fde7-456e-ad58-017ecbbf6f20	83c255dd-b031-4b74-b159-8875d140728c	51f926b0-2bd4-447f-a320-08158205f3e2	8f94cb85-5b54-4b5a-affc-d07300fef7c3	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-06-26 06:00:00+07
03d2f2f4-5091-494e-80c5-020aa070ab4f	83c255dd-b031-4b74-b159-8875d140728c	51f926b0-2bd4-447f-a320-08158205f3e2	8f94cb85-5b54-4b5a-affc-d07300fef7c3	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-07-03 07:00:00+07
14873164-5386-4b3b-80ef-8734a1e47f4b	83c255dd-b031-4b74-b159-8875d140728c	6be56829-2558-4046-9b19-c5041857a0e4	8f94cb85-5b54-4b5a-affc-d07300fef7c3	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-10-09 03:00:00+07
89d1edfe-ceca-4907-8ad9-60086064eb5d	83c255dd-b031-4b74-b159-8875d140728c	6be56829-2558-4046-9b19-c5041857a0e4	8f94cb85-5b54-4b5a-affc-d07300fef7c3	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-10-16 03:45:00+07
8b736554-82d8-4686-9066-584b76c57476	83c255dd-b031-4b74-b159-8875d140728c	bd2fd52c-b0f6-41e9-bb06-e4e8ece5d4b9	8f94cb85-5b54-4b5a-affc-d07300fef7c3	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-08-26 08:00:00+07
seed-core-event-upcoming-cleaning-created	seed-core-clinic	seed-core-appointment-upcoming-cleaning	seed-core-user-andrea	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-28 04:27:06.807+07
seed-core-event-upcoming-checkup-created	seed-core-clinic	seed-core-appointment-upcoming-checkup	seed-core-user-andrea	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-28 04:27:06.807+07
seed-core-event-past-filling-created	seed-core-clinic	seed-core-appointment-past-filling	seed-core-user-andrea	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-06-24 06:00:00+07
seed-core-event-past-filling-terminal	seed-core-clinic	seed-core-appointment-past-filling	seed-core-user-andrea	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-07-01 07:00:00+07
seed-core-event-past-cleaning-created	seed-core-clinic	seed-core-appointment-past-cleaning	seed-core-user-andrea	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-10-07 03:00:00+07
seed-core-event-past-cleaning-terminal	seed-core-clinic	seed-core-appointment-past-cleaning	seed-core-user-andrea	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-10-14 03:45:00+07
seed-core-event-cancelled-whitening-created	seed-core-clinic	seed-core-appointment-cancelled-whitening	seed-core-user-andrea	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-08-24 08:00:00+07
seed-core-event-cancelled-whitening-terminal	seed-core-clinic	seed-core-appointment-cancelled-whitening	seed-core-user-andrea	2	CANCELLED	CONFIRMED	CANCELLED	\N	\N	Synthetic demo lifecycle event	2026-08-30 08:00:00+07
seed-core-event-missed-checkup-created	seed-core-clinic	seed-core-appointment-missed-checkup	seed-core-user-andrea	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-06 01:30:00+07
seed-core-event-missed-checkup-terminal	seed-core-clinic	seed-core-appointment-missed-checkup	seed-core-user-andrea	2	NO_SHOW	CONFIRMED	NO_SHOW	\N	\N	Synthetic demo lifecycle event	2026-11-13 02:00:00+07
70b168d8-ed0f-4eca-a582-1e6a3f88e497	83c255dd-b031-4b74-b159-8875d140728c	bd2fd52c-b0f6-41e9-bb06-e4e8ece5d4b9	8f94cb85-5b54-4b5a-affc-d07300fef7c3	2	CANCELLED	CONFIRMED	CANCELLED	\N	\N	Synthetic demo lifecycle event	2026-09-01 08:00:00+07
60ee5fc8-2d6d-44dd-883b-88dc39b471e7	83c255dd-b031-4b74-b159-8875d140728c	650514ee-ee3f-44ca-b852-2471aad629e9	8f94cb85-5b54-4b5a-affc-d07300fef7c3	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-09 01:30:00+07
dea9982a-ca26-43fd-a902-e3c45cf874e8	83c255dd-b031-4b74-b159-8875d140728c	650514ee-ee3f-44ca-b852-2471aad629e9	8f94cb85-5b54-4b5a-affc-d07300fef7c3	2	NO_SHOW	CONFIRMED	NO_SHOW	\N	\N	Synthetic demo lifecycle event	2026-11-16 02:00:00+07
f67158d7-e7e1-4fec-8c83-feb4f1bb8351	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ab14a2f9-e26b-44c0-a5ff-8bd3ffce843a	9ba8192e-6e26-4f02-854e-595055bfad59	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
1d5df4af-2c87-4649-8c15-ca5f95fae9ac	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9f31b308-912e-4722-b201-65306bd5541e	9ba8192e-6e26-4f02-854e-595055bfad59	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
680280b3-76cd-4ce0-8a4d-e3cd4855cae8	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	b7c712ec-fc8c-4a64-8f9a-86ce6a03590d	9ba8192e-6e26-4f02-854e-595055bfad59	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-06-26 06:00:00+07
a7ee7d5e-85e5-4385-8b93-fd807d30b8a3	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	b7c712ec-fc8c-4a64-8f9a-86ce6a03590d	9ba8192e-6e26-4f02-854e-595055bfad59	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-07-03 07:00:00+07
a744368e-aa78-4742-8680-56089253edd8	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	bc4d9464-1ef7-4872-990f-18b0d5096d2f	9ba8192e-6e26-4f02-854e-595055bfad59	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-10-09 03:00:00+07
cfbd084d-b256-4d75-bd43-bb091534fb89	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	bc4d9464-1ef7-4872-990f-18b0d5096d2f	9ba8192e-6e26-4f02-854e-595055bfad59	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-10-16 03:45:00+07
52adca28-8bbc-423c-8162-5a0d2cc2a7d2	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	76921d21-4880-4acb-9e2f-6f3837c268f3	9ba8192e-6e26-4f02-854e-595055bfad59	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-08-26 08:00:00+07
e1ec6fac-1dc3-4470-b062-3524d422ad00	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	76921d21-4880-4acb-9e2f-6f3837c268f3	9ba8192e-6e26-4f02-854e-595055bfad59	2	CANCELLED	CONFIRMED	CANCELLED	\N	\N	Synthetic demo lifecycle event	2026-09-01 08:00:00+07
cmx2qm45b0004k6icn2enweov	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9f31b308-912e-4722-b201-65306bd5541e	9ba8192e-6e26-4f02-854e-595055bfad59	2	CANCELLED	CONFIRMED	CANCELLED	{"endsAt": "2026-12-03T01:30:00.000Z", "status": "CONFIRMED", "version": 1, "startsAt": "2026-12-03T01:00:00.000Z"}	{"reason": "Feeling unwell", "status": "CANCELLED", "cancelledAt": "2026-11-30T03:57:41.366Z", "requestHash": "d9f24dd32ca51d1731c5980f130c06472b2875878352120cd026cf1cfe959b23", "idempotencyKey": "7bf6cc9c-a8ba-4ced-b80e-72806cdcf65a"}	Feeling unwell	2026-11-30 03:57:41.366+07
1f3a9d6f-bacb-417d-88b5-1a24c1df6e32	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	40643b13-2446-4db4-be3a-4b2e94bbf67b	c86c251f-b6fc-4e74-ad4d-70f7660376ed	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
897a2163-e599-47e4-8ec3-ab14c09606eb	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	5a897818-f101-4ee6-900e-b500925752bd	c86c251f-b6fc-4e74-ad4d-70f7660376ed	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
a54a3392-43ec-4600-b514-3a1c7dc8a252	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	215a2e13-c1b0-4240-89d5-adef63f7056f	c86c251f-b6fc-4e74-ad4d-70f7660376ed	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-06-26 06:00:00+07
69b8436d-8257-40e8-81da-c7b0798fee60	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	215a2e13-c1b0-4240-89d5-adef63f7056f	c86c251f-b6fc-4e74-ad4d-70f7660376ed	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-07-03 07:00:00+07
c0cb1ea4-82bd-449a-8a8d-513f9624c8e7	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	12bcba74-8fd4-42a3-8b40-bb673a7c7084	c86c251f-b6fc-4e74-ad4d-70f7660376ed	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-10-09 03:00:00+07
2136af64-5fa9-4bf5-a851-00806e6399f5	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	12bcba74-8fd4-42a3-8b40-bb673a7c7084	c86c251f-b6fc-4e74-ad4d-70f7660376ed	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-10-16 03:45:00+07
98e53b13-66b5-4aad-a224-48f1adaa59cd	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	e3a7695e-0797-453c-96c1-a8af4e6e97cd	c86c251f-b6fc-4e74-ad4d-70f7660376ed	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-08-26 08:00:00+07
85ae7748-ec04-48b2-828f-771d231f02ed	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	e3a7695e-0797-453c-96c1-a8af4e6e97cd	c86c251f-b6fc-4e74-ad4d-70f7660376ed	2	CANCELLED	CONFIRMED	CANCELLED	\N	\N	Synthetic demo lifecycle event	2026-09-01 08:00:00+07
b2e11b83-a5de-4ca0-b00e-6fc7f5fdb178	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	9e4d5b11-c2db-4bf4-b34f-3d7dec87d137	c86c251f-b6fc-4e74-ad4d-70f7660376ed	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-09 01:30:00+07
2a5f3e3e-f0e3-4e95-a384-e846720186de	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	9e4d5b11-c2db-4bf4-b34f-3d7dec87d137	c86c251f-b6fc-4e74-ad4d-70f7660376ed	2	NO_SHOW	CONFIRMED	NO_SHOW	\N	\N	Synthetic demo lifecycle event	2026-11-16 02:00:00+07
e0e95f58-6142-4dfb-acd3-9dbef1842122	e96c3675-a06f-421d-a863-2157ccfe4bdb	c001bf62-73e4-43bc-a0b4-d061cd25f094	e4a98465-93ad-4b72-846c-03ab2b71f7a2	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-28 04:27:06.807+07
00862d8f-21b6-4546-979c-2a97a64cb5a9	e96c3675-a06f-421d-a863-2157ccfe4bdb	ba7cd6a5-b1a7-48a0-a938-f66f2bad79f7	e4a98465-93ad-4b72-846c-03ab2b71f7a2	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-28 04:27:06.807+07
5c01d821-b4fb-4804-b33f-a3fb6055d1d8	e96c3675-a06f-421d-a863-2157ccfe4bdb	c457466e-58ab-41f1-a0dc-03ddfb8a69f8	e4a98465-93ad-4b72-846c-03ab2b71f7a2	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-06-24 06:00:00+07
2b5a232f-efef-4183-a343-4dafe4d6e23c	e96c3675-a06f-421d-a863-2157ccfe4bdb	c457466e-58ab-41f1-a0dc-03ddfb8a69f8	e4a98465-93ad-4b72-846c-03ab2b71f7a2	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-07-01 07:00:00+07
e1f965dd-2efe-464b-96aa-bba25dfb3ee4	e96c3675-a06f-421d-a863-2157ccfe4bdb	4312a9fc-6f6a-473e-9b03-9fd5913c652b	e4a98465-93ad-4b72-846c-03ab2b71f7a2	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-10-07 03:00:00+07
7a23da0e-333d-4e40-9db1-62d79d0a881b	e96c3675-a06f-421d-a863-2157ccfe4bdb	4312a9fc-6f6a-473e-9b03-9fd5913c652b	e4a98465-93ad-4b72-846c-03ab2b71f7a2	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-10-14 03:45:00+07
7ee515ec-7ea6-48d4-a3f4-051ce80d09fb	e96c3675-a06f-421d-a863-2157ccfe4bdb	0d70d30e-f916-4cd5-a79a-590e5f99eb8b	e4a98465-93ad-4b72-846c-03ab2b71f7a2	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-08-24 08:00:00+07
57b29700-b5e9-4c63-a28d-a5214c9bb3dd	e96c3675-a06f-421d-a863-2157ccfe4bdb	0d70d30e-f916-4cd5-a79a-590e5f99eb8b	e4a98465-93ad-4b72-846c-03ab2b71f7a2	2	CANCELLED	CONFIRMED	CANCELLED	\N	\N	Synthetic demo lifecycle event	2026-08-30 08:00:00+07
1034e983-7a5b-4c19-8d30-c5e1af8ff754	e96c3675-a06f-421d-a863-2157ccfe4bdb	0d24d524-e455-4b95-b0b1-c0cda6d821ba	e4a98465-93ad-4b72-846c-03ab2b71f7a2	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-06 01:30:00+07
3257d3c2-0d1b-4bbb-ad35-2103fc909193	e96c3675-a06f-421d-a863-2157ccfe4bdb	0d24d524-e455-4b95-b0b1-c0cda6d821ba	e4a98465-93ad-4b72-846c-03ab2b71f7a2	2	NO_SHOW	CONFIRMED	NO_SHOW	\N	\N	Synthetic demo lifecycle event	2026-11-13 02:00:00+07
10579795-3756-495c-9939-dad779486c94	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	790e0115-0384-4f5e-86d3-988de310448c	8b3a046b-2f68-4016-9711-c634ad3899a9	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-28 04:27:06.807+07
a69e8035-d212-4730-9b72-632a9220191e	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	99708183-f4bb-4348-87df-7bf436765df4	8b3a046b-2f68-4016-9711-c634ad3899a9	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-28 04:27:06.807+07
9ca46b87-34a0-4128-b3f9-a98e54894b1d	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	ac8acb73-1f20-4ad0-b8fd-fea8618136c4	8b3a046b-2f68-4016-9711-c634ad3899a9	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-06-24 06:00:00+07
cbbd62b3-3ecd-4dd0-b88a-6f884bd86393	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	ac8acb73-1f20-4ad0-b8fd-fea8618136c4	8b3a046b-2f68-4016-9711-c634ad3899a9	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-07-01 07:00:00+07
c7a135b1-c70a-4634-804a-11e16cc0d468	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	d7c2df86-840f-4940-89ee-b9cf7c55e82f	8b3a046b-2f68-4016-9711-c634ad3899a9	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-10-07 03:00:00+07
45959b14-75a6-4be6-8176-5d4555232a51	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	5f1c0058-cae1-454a-b1d5-2e7d09a4479c	9ba8192e-6e26-4f02-854e-595055bfad59	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-09 01:30:00+07
5322d173-1d6f-4aee-aff7-d24eb9715885	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	5f1c0058-cae1-454a-b1d5-2e7d09a4479c	9ba8192e-6e26-4f02-854e-595055bfad59	2	NO_SHOW	CONFIRMED	NO_SHOW	\N	\N	Synthetic demo lifecycle event	2026-11-16 02:00:00+07
267f6e6a-54df-4039-adc7-fedaf2948578	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	d7c2df86-840f-4940-89ee-b9cf7c55e82f	8b3a046b-2f68-4016-9711-c634ad3899a9	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-10-14 03:45:00+07
642854fa-1808-45ac-bfb0-76719d3cf73e	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	d2deb6b8-8a34-48c0-bca9-bd11b65b1da0	8b3a046b-2f68-4016-9711-c634ad3899a9	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-08-24 08:00:00+07
e9b0037a-3276-4d63-a7ae-04c136013e19	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	d2deb6b8-8a34-48c0-bca9-bd11b65b1da0	8b3a046b-2f68-4016-9711-c634ad3899a9	2	CANCELLED	CONFIRMED	CANCELLED	\N	\N	Synthetic demo lifecycle event	2026-08-30 08:00:00+07
434474d6-1c45-44a0-b215-ca5c00e4e65f	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	085631b4-2367-44f3-8869-17a2c343f6f1	8b3a046b-2f68-4016-9711-c634ad3899a9	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-06 01:30:00+07
190bf494-0f43-4d34-b0d0-c49055ede53b	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	085631b4-2367-44f3-8869-17a2c343f6f1	8b3a046b-2f68-4016-9711-c634ad3899a9	2	NO_SHOW	CONFIRMED	NO_SHOW	\N	\N	Synthetic demo lifecycle event	2026-11-13 02:00:00+07
1883e75b-5a6c-4625-8fad-3367af5f6e77	977d92e1-3eb3-4f76-852c-f188c3948894	9e961699-5217-4447-8806-f8f20a0e7792	6b1af412-b7e7-43f0-aa80-423fe213a16c	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
bde803fc-3b71-4f2d-a650-9c7f24bc8751	977d92e1-3eb3-4f76-852c-f188c3948894	6daa42de-d508-4a09-9de5-0de03dabfdca	6b1af412-b7e7-43f0-aa80-423fe213a16c	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
31436225-b188-4e35-a0db-24941e12dae9	977d92e1-3eb3-4f76-852c-f188c3948894	f890f52f-f423-4ba7-bc46-41cdc0fc08bb	6b1af412-b7e7-43f0-aa80-423fe213a16c	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-06-26 06:00:00+07
1eeebf36-cd49-4d0c-8b4b-356744388224	977d92e1-3eb3-4f76-852c-f188c3948894	f890f52f-f423-4ba7-bc46-41cdc0fc08bb	6b1af412-b7e7-43f0-aa80-423fe213a16c	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-07-03 07:00:00+07
fd8744f0-6ff8-4db4-9d54-eccbef24f449	977d92e1-3eb3-4f76-852c-f188c3948894	05b044f7-5e52-4e11-baca-54bfb2448048	6b1af412-b7e7-43f0-aa80-423fe213a16c	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-10-09 03:00:00+07
49a998de-d272-4e53-8794-74c7c98cfc1f	977d92e1-3eb3-4f76-852c-f188c3948894	05b044f7-5e52-4e11-baca-54bfb2448048	6b1af412-b7e7-43f0-aa80-423fe213a16c	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-10-16 03:45:00+07
6331c6c4-c3fe-441e-83ed-0557393bf6f7	977d92e1-3eb3-4f76-852c-f188c3948894	4115a98b-177a-4d46-b18b-6842a93f9001	6b1af412-b7e7-43f0-aa80-423fe213a16c	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-08-26 08:00:00+07
a80a6b5a-3f19-4843-aac0-84ffee9f158e	977d92e1-3eb3-4f76-852c-f188c3948894	4115a98b-177a-4d46-b18b-6842a93f9001	6b1af412-b7e7-43f0-aa80-423fe213a16c	2	CANCELLED	CONFIRMED	CANCELLED	\N	\N	Synthetic demo lifecycle event	2026-09-01 08:00:00+07
07c2ce5a-a789-4d32-b2b8-89a15fcb98fd	977d92e1-3eb3-4f76-852c-f188c3948894	11f96cc5-a116-42e3-ab48-efee5e10bcd9	6b1af412-b7e7-43f0-aa80-423fe213a16c	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-09 01:30:00+07
30e068cf-180c-46a6-a8be-63484747918e	977d92e1-3eb3-4f76-852c-f188c3948894	11f96cc5-a116-42e3-ab48-efee5e10bcd9	6b1af412-b7e7-43f0-aa80-423fe213a16c	2	NO_SHOW	CONFIRMED	NO_SHOW	\N	\N	Synthetic demo lifecycle event	2026-11-16 02:00:00+07
2c1d63b7-01bb-4905-a934-0820c3ab755e	f244639d-8b8f-4f48-a548-611bb0acd4bf	6b500823-8d92-435b-aff6-3257f2d31b12	26cb1233-09b8-4d5c-bf64-43dbdb718cec	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
38da1000-ff1a-48b7-91dd-7878a112b2a3	f244639d-8b8f-4f48-a548-611bb0acd4bf	a439a2bd-3ad8-4f93-8b71-2d66fe825eee	26cb1233-09b8-4d5c-bf64-43dbdb718cec	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-30 04:27:06.807+07
669384a8-77d0-4ecb-ab2a-a7d0c927248f	f244639d-8b8f-4f48-a548-611bb0acd4bf	860831a3-ebd9-413f-9965-ab37976af2fc	26cb1233-09b8-4d5c-bf64-43dbdb718cec	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-06-26 06:00:00+07
f96b53cc-060a-44c6-a2f0-1d24f26216a3	f244639d-8b8f-4f48-a548-611bb0acd4bf	860831a3-ebd9-413f-9965-ab37976af2fc	26cb1233-09b8-4d5c-bf64-43dbdb718cec	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-07-03 07:00:00+07
81e391fe-18ec-43b6-a83a-80d69c097d35	f244639d-8b8f-4f48-a548-611bb0acd4bf	10b82ddb-47e2-4726-adae-d5779d04d8ba	26cb1233-09b8-4d5c-bf64-43dbdb718cec	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-10-09 03:00:00+07
1142aa37-38c7-4f48-82fe-cf3ce5e06725	f244639d-8b8f-4f48-a548-611bb0acd4bf	10b82ddb-47e2-4726-adae-d5779d04d8ba	26cb1233-09b8-4d5c-bf64-43dbdb718cec	2	COMPLETED	CONFIRMED	COMPLETED	\N	\N	Synthetic demo lifecycle event	2026-10-16 03:45:00+07
0327b6fe-7c36-4e79-9651-4feb8507fcd1	f244639d-8b8f-4f48-a548-611bb0acd4bf	6e48cea1-dd3d-4ebe-b9d1-a6a636e38167	26cb1233-09b8-4d5c-bf64-43dbdb718cec	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-08-26 08:00:00+07
065fd536-39f3-4d33-8fc8-38ee9a65d397	f244639d-8b8f-4f48-a548-611bb0acd4bf	6e48cea1-dd3d-4ebe-b9d1-a6a636e38167	26cb1233-09b8-4d5c-bf64-43dbdb718cec	2	CANCELLED	CONFIRMED	CANCELLED	\N	\N	Synthetic demo lifecycle event	2026-09-01 08:00:00+07
99efcfaa-552a-4962-b729-0e0749db5565	f244639d-8b8f-4f48-a548-611bb0acd4bf	1992f1a4-ed38-4c0d-a399-709e33d81f4f	26cb1233-09b8-4d5c-bf64-43dbdb718cec	1	CREATED	\N	CONFIRMED	\N	\N	\N	2026-11-09 01:30:00+07
d08955f5-c6b2-4f70-b494-247313cb5a0f	f244639d-8b8f-4f48-a548-611bb0acd4bf	1992f1a4-ed38-4c0d-a399-709e33d81f4f	26cb1233-09b8-4d5c-bf64-43dbdb718cec	2	NO_SHOW	CONFIRMED	NO_SHOW	\N	\N	Synthetic demo lifecycle event	2026-11-16 02:00:00+07
\.


--
-- Data for Name: availability_rule; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.availability_rule (id, "clinicId", "dentistId", "dayOfWeek", "startMinute", "endMinute", "slotIntervalMinutes", "isActive", "createdAt", "updatedAt") FROM stdin;
seed-core-rule-maria-santos-1-540	seed-core-clinic	seed-core-dentist-maria-santos	1	540	720	30	t	2026-11-28 04:27:07.154	2026-11-28 04:27:07.154
seed-core-rule-maria-santos-1-780	seed-core-clinic	seed-core-dentist-maria-santos	1	780	1080	30	t	2026-11-28 04:27:07.157	2026-11-28 04:27:07.157
seed-core-rule-maria-santos-2-540	seed-core-clinic	seed-core-dentist-maria-santos	2	540	720	30	t	2026-11-28 04:27:07.159	2026-11-28 04:27:07.159
seed-core-rule-maria-santos-2-780	seed-core-clinic	seed-core-dentist-maria-santos	2	780	1080	30	t	2026-11-28 04:27:07.162	2026-11-28 04:27:07.162
seed-core-rule-maria-santos-3-540	seed-core-clinic	seed-core-dentist-maria-santos	3	540	720	30	t	2026-11-28 04:27:07.164	2026-11-28 04:27:07.164
seed-core-rule-maria-santos-3-780	seed-core-clinic	seed-core-dentist-maria-santos	3	780	1080	30	t	2026-11-28 04:27:07.166	2026-11-28 04:27:07.166
seed-core-rule-maria-santos-4-540	seed-core-clinic	seed-core-dentist-maria-santos	4	540	720	30	t	2026-11-28 04:27:07.167	2026-11-28 04:27:07.167
seed-core-rule-maria-santos-4-780	seed-core-clinic	seed-core-dentist-maria-santos	4	780	1080	30	t	2026-11-28 04:27:07.169	2026-11-28 04:27:07.169
seed-core-rule-maria-santos-5-540	seed-core-clinic	seed-core-dentist-maria-santos	5	540	720	30	t	2026-11-28 04:27:07.171	2026-11-28 04:27:07.171
seed-core-rule-maria-santos-5-780	seed-core-clinic	seed-core-dentist-maria-santos	5	780	1080	30	t	2026-11-28 04:27:07.173	2026-11-28 04:27:07.173
seed-core-rule-maria-santos-6-540	seed-core-clinic	seed-core-dentist-maria-santos	6	540	720	30	t	2026-11-28 04:27:07.175	2026-11-28 04:27:07.175
seed-core-rule-maria-santos-6-780	seed-core-clinic	seed-core-dentist-maria-santos	6	780	1080	30	t	2026-11-28 04:27:07.177	2026-11-28 04:27:07.177
seed-core-rule-paolo-lim-1-540	seed-core-clinic	seed-core-dentist-paolo-lim	1	540	720	30	t	2026-11-28 04:27:07.206	2026-11-28 04:27:07.206
seed-core-rule-paolo-lim-1-780	seed-core-clinic	seed-core-dentist-paolo-lim	1	780	1080	30	t	2026-11-28 04:27:07.208	2026-11-28 04:27:07.208
seed-core-rule-paolo-lim-2-540	seed-core-clinic	seed-core-dentist-paolo-lim	2	540	720	30	t	2026-11-28 04:27:07.209	2026-11-28 04:27:07.209
seed-core-rule-paolo-lim-2-780	seed-core-clinic	seed-core-dentist-paolo-lim	2	780	1080	30	t	2026-11-28 04:27:07.21	2026-11-28 04:27:07.21
seed-core-rule-paolo-lim-3-540	seed-core-clinic	seed-core-dentist-paolo-lim	3	540	720	30	t	2026-11-28 04:27:07.212	2026-11-28 04:27:07.212
seed-core-rule-paolo-lim-3-780	seed-core-clinic	seed-core-dentist-paolo-lim	3	780	1080	30	t	2026-11-28 04:27:07.213	2026-11-28 04:27:07.213
seed-core-rule-paolo-lim-4-540	seed-core-clinic	seed-core-dentist-paolo-lim	4	540	720	30	t	2026-11-28 04:27:07.214	2026-11-28 04:27:07.214
seed-core-rule-paolo-lim-4-780	seed-core-clinic	seed-core-dentist-paolo-lim	4	780	1080	30	t	2026-11-28 04:27:07.215	2026-11-28 04:27:07.215
seed-core-rule-paolo-lim-5-540	seed-core-clinic	seed-core-dentist-paolo-lim	5	540	720	30	t	2026-11-28 04:27:07.217	2026-11-28 04:27:07.217
seed-core-rule-paolo-lim-5-780	seed-core-clinic	seed-core-dentist-paolo-lim	5	780	1080	30	t	2026-11-28 04:27:07.218	2026-11-28 04:27:07.218
seed-core-rule-paolo-lim-6-540	seed-core-clinic	seed-core-dentist-paolo-lim	6	540	720	30	t	2026-11-28 04:27:07.22	2026-11-28 04:27:07.22
seed-core-rule-paolo-lim-6-780	seed-core-clinic	seed-core-dentist-paolo-lim	6	780	1080	30	t	2026-11-28 04:27:07.222	2026-11-28 04:27:07.222
6db8e423-41ae-402d-a622-b7bcf70b6f84	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	6	540	720	30	t	2026-11-28 08:25:39.464	2026-11-28 08:25:39.464
f09745e9-6d57-4071-b00c-294886dc32a9	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	6	780	1080	30	t	2026-11-28 08:25:39.465	2026-11-28 08:25:39.465
9040af4f-510d-46a9-9366-9bb03e0d6a4a	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	1	540	720	30	t	2026-11-28 08:26:59.105	2026-11-28 08:26:59.105
1dd0f426-aab1-4abe-ab57-25fbfd69f6a9	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	1	780	1080	30	t	2026-11-28 08:26:59.106	2026-11-28 08:26:59.106
642683e4-297f-4d66-a663-a76482622a8a	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	2	540	720	30	t	2026-11-28 08:26:59.108	2026-11-28 08:26:59.108
e075050a-0299-4e7a-bb47-1b70c088c80e	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	2	780	1080	30	t	2026-11-28 08:26:59.11	2026-11-28 08:26:59.11
037622bd-ab6e-4734-98ba-748bed479e63	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	3	540	720	30	t	2026-11-28 08:26:59.112	2026-11-28 08:26:59.112
a8813e79-9d23-475c-802b-27aab0825141	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	3	780	1080	30	t	2026-11-28 08:26:59.114	2026-11-28 08:26:59.114
26678aa6-9ee5-4d53-92fb-fb9d56c9e1c0	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	4	540	720	30	t	2026-11-28 08:26:59.116	2026-11-28 08:26:59.116
3fb52885-71fd-47f2-aa8a-bdfc534e7041	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	4	780	1080	30	t	2026-11-28 08:26:59.118	2026-11-28 08:26:59.118
111cb851-e7cb-4902-a85e-6d82b74e96ea	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	5	540	720	30	t	2026-11-28 08:26:59.12	2026-11-28 08:26:59.12
df54137c-2733-42bb-acc7-3e4eacd2b71e	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	5	780	1080	30	t	2026-11-28 08:26:59.121	2026-11-28 08:26:59.121
7bb8d4fb-6104-4ad6-a177-9b4e88a24dad	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	6	540	720	30	t	2026-11-28 08:26:59.122	2026-11-28 08:26:59.122
033c5622-a98f-40f2-87e8-9006b5276e73	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	6	780	1080	30	t	2026-11-28 08:26:59.124	2026-11-28 08:26:59.124
ea8bb838-c909-4d80-bbb6-36475bcd872e	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	1	540	720	30	t	2026-11-28 08:26:59.125	2026-11-28 08:26:59.125
0700dd16-e590-4150-8a2a-7a91337fec62	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	1	780	1080	30	t	2026-11-28 08:26:59.128	2026-11-28 08:26:59.128
9c57e32e-5821-4598-9665-9beeee11adfc	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	2	540	720	30	t	2026-11-28 08:26:59.131	2026-11-28 08:26:59.131
a96326e2-d6e5-473f-a8b4-545a58e67a68	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	2	780	1080	30	t	2026-11-28 08:26:59.133	2026-11-28 08:26:59.133
09ad56a7-62bf-4c8c-91e0-b45f31bcfe4a	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	3	540	720	30	t	2026-11-28 08:26:59.143	2026-11-28 08:26:59.143
f625b6ee-dff3-49c8-a895-35e1decbb486	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	3	780	1080	30	t	2026-11-28 08:26:59.145	2026-11-28 08:26:59.145
e5dca277-6b3b-430a-b36e-031224ec712a	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	4	540	720	30	t	2026-11-28 08:26:59.148	2026-11-28 08:26:59.148
c0e2452c-a7d0-4f09-b92b-fbc341f2cee3	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	4	780	1080	30	t	2026-11-28 08:26:59.15	2026-11-28 08:26:59.15
a1bee27e-0b38-4748-a52d-1393c1ececcb	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	5	540	720	30	t	2026-11-28 08:26:59.152	2026-11-28 08:26:59.152
ce2d28d3-712d-4bdd-81bc-bee5723ddcf0	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	5	780	1080	30	t	2026-11-28 08:26:59.154	2026-11-28 08:26:59.154
e32797f1-40e0-4de0-8eec-79ddc7cc8320	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	6	540	720	30	t	2026-11-28 08:26:59.156	2026-11-28 08:26:59.156
2eb4c008-dc4c-4d3c-aab0-5af33d3d3053	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	1	540	720	30	t	2026-11-28 08:25:39.447	2026-11-28 08:25:39.447
3778c8af-3efe-45ac-b08a-1886d6c8f9ac	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	1	780	1080	30	t	2026-11-28 08:25:39.448	2026-11-28 08:25:39.448
f2d9e511-ebf4-45e9-bf24-7d734976047e	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	2	540	720	30	t	2026-11-28 08:25:39.449	2026-11-28 08:25:39.449
b6da49c0-e51a-420e-a962-6ad328f8a103	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	2	780	1080	30	t	2026-11-28 08:25:39.449	2026-11-28 08:25:39.449
c9631fcb-590a-4230-8f1d-c2ea80eec189	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	3	540	720	30	t	2026-11-28 08:25:39.45	2026-11-28 08:25:39.45
9cc4eefc-af10-45b8-8b58-53d0af2fcd41	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	3	780	1080	30	t	2026-11-28 08:25:39.451	2026-11-28 08:25:39.451
a45eabab-c39a-453f-bb6e-6a6f132ad134	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	4	540	720	30	t	2026-11-28 08:25:39.451	2026-11-28 08:25:39.451
6c0366bb-2baa-4b76-b96d-c48879f0b5c1	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	4	780	1080	30	t	2026-11-28 08:25:39.452	2026-11-28 08:25:39.452
82e21aea-9fc4-4223-88d7-ad4b67c7b34a	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	5	540	720	30	t	2026-11-28 08:25:39.453	2026-11-28 08:25:39.453
3384fb76-c4f1-45e2-a2a8-89d392267c2c	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	5	780	1080	30	t	2026-11-28 08:25:39.454	2026-11-28 08:25:39.454
7e78ed61-30dc-4f0e-8184-030137824b9a	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	6	540	720	30	t	2026-11-28 08:25:39.454	2026-11-28 08:25:39.454
7b8d0be8-8a8a-412f-bc18-67a36aa6fc9c	e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	6	780	1080	30	t	2026-11-28 08:25:39.455	2026-11-28 08:25:39.455
85fe5263-4335-4d47-866c-1c0f2f7bcf30	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	1	540	720	30	t	2026-11-28 08:25:39.456	2026-11-28 08:25:39.456
a8811c8c-4a48-4325-b536-e8a5ca5d13ad	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	1	780	1080	30	t	2026-11-28 08:25:39.457	2026-11-28 08:25:39.457
33cd7e3a-954c-4853-b2f5-20390f5d7451	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	2	540	720	30	t	2026-11-28 08:25:39.458	2026-11-28 08:25:39.458
56a11525-7cc5-434d-8f00-f236099a6ede	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	2	780	1080	30	t	2026-11-28 08:25:39.459	2026-11-28 08:25:39.459
001dec10-35bc-4696-a7bc-1fa184e7b635	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	3	540	720	30	t	2026-11-28 08:25:39.46	2026-11-28 08:25:39.46
4b40a5c4-8ea2-4893-9463-10f99f90113a	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	3	780	1080	30	t	2026-11-28 08:25:39.46	2026-11-28 08:25:39.46
3c085c8f-b183-463b-93b7-81ae9bbe8fd6	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	4	540	720	30	t	2026-11-28 08:25:39.461	2026-11-28 08:25:39.461
25b96c70-444e-4fcc-9387-a8352378d5af	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	4	780	1080	30	t	2026-11-28 08:25:39.462	2026-11-28 08:25:39.462
504d158e-e792-48ea-a9d2-0f1ede0b8b6e	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	5	540	720	30	t	2026-11-28 08:25:39.462	2026-11-28 08:25:39.462
12689afa-1ef9-4d75-8afc-fc38712f6f4a	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	5	780	1080	30	t	2026-11-28 08:25:39.463	2026-11-28 08:25:39.463
seed-registration-rule-maria-santos-1-540	seed-registration-clinic	seed-registration-dentist-maria-santos	1	540	720	30	t	2026-11-28 08:18:24.694	2026-11-28 08:18:24.694
seed-registration-rule-maria-santos-1-780	seed-registration-clinic	seed-registration-dentist-maria-santos	1	780	1080	30	t	2026-11-28 08:18:24.697	2026-11-28 08:18:24.697
seed-registration-rule-maria-santos-2-540	seed-registration-clinic	seed-registration-dentist-maria-santos	2	540	720	30	t	2026-11-28 08:18:24.698	2026-11-28 08:18:24.698
seed-registration-rule-maria-santos-2-780	seed-registration-clinic	seed-registration-dentist-maria-santos	2	780	1080	30	t	2026-11-28 08:18:24.7	2026-11-28 08:18:24.7
seed-registration-rule-maria-santos-3-540	seed-registration-clinic	seed-registration-dentist-maria-santos	3	540	720	30	t	2026-11-28 08:18:24.702	2026-11-28 08:18:24.702
seed-registration-rule-maria-santos-3-780	seed-registration-clinic	seed-registration-dentist-maria-santos	3	780	1080	30	t	2026-11-28 08:18:24.704	2026-11-28 08:18:24.704
seed-registration-rule-maria-santos-4-540	seed-registration-clinic	seed-registration-dentist-maria-santos	4	540	720	30	t	2026-11-28 08:18:24.706	2026-11-28 08:18:24.706
seed-registration-rule-maria-santos-4-780	seed-registration-clinic	seed-registration-dentist-maria-santos	4	780	1080	30	t	2026-11-28 08:18:24.707	2026-11-28 08:18:24.707
seed-registration-rule-maria-santos-5-540	seed-registration-clinic	seed-registration-dentist-maria-santos	5	540	720	30	t	2026-11-28 08:18:24.709	2026-11-28 08:18:24.709
seed-registration-rule-maria-santos-5-780	seed-registration-clinic	seed-registration-dentist-maria-santos	5	780	1080	30	t	2026-11-28 08:18:24.71	2026-11-28 08:18:24.71
seed-registration-rule-maria-santos-6-540	seed-registration-clinic	seed-registration-dentist-maria-santos	6	540	720	30	t	2026-11-28 08:18:24.711	2026-11-28 08:18:24.711
seed-registration-rule-maria-santos-6-780	seed-registration-clinic	seed-registration-dentist-maria-santos	6	780	1080	30	t	2026-11-28 08:18:24.713	2026-11-28 08:18:24.713
seed-registration-rule-paolo-lim-1-540	seed-registration-clinic	seed-registration-dentist-paolo-lim	1	540	720	30	t	2026-11-28 08:18:24.732	2026-11-28 08:18:24.732
seed-registration-rule-paolo-lim-1-780	seed-registration-clinic	seed-registration-dentist-paolo-lim	1	780	1080	30	t	2026-11-28 08:18:24.733	2026-11-28 08:18:24.733
seed-registration-rule-paolo-lim-2-540	seed-registration-clinic	seed-registration-dentist-paolo-lim	2	540	720	30	t	2026-11-28 08:18:24.735	2026-11-28 08:18:24.735
seed-registration-rule-paolo-lim-2-780	seed-registration-clinic	seed-registration-dentist-paolo-lim	2	780	1080	30	t	2026-11-28 08:18:24.737	2026-11-28 08:18:24.737
seed-registration-rule-paolo-lim-3-540	seed-registration-clinic	seed-registration-dentist-paolo-lim	3	540	720	30	t	2026-11-28 08:18:24.738	2026-11-28 08:18:24.738
seed-registration-rule-paolo-lim-3-780	seed-registration-clinic	seed-registration-dentist-paolo-lim	3	780	1080	30	t	2026-11-28 08:18:24.741	2026-11-28 08:18:24.741
seed-registration-rule-paolo-lim-4-540	seed-registration-clinic	seed-registration-dentist-paolo-lim	4	540	720	30	t	2026-11-28 08:18:24.744	2026-11-28 08:18:24.744
seed-registration-rule-paolo-lim-4-780	seed-registration-clinic	seed-registration-dentist-paolo-lim	4	780	1080	30	t	2026-11-28 08:18:24.746	2026-11-28 08:18:24.746
seed-registration-rule-paolo-lim-5-540	seed-registration-clinic	seed-registration-dentist-paolo-lim	5	540	720	30	t	2026-11-28 08:18:24.748	2026-11-28 08:18:24.748
seed-registration-rule-paolo-lim-5-780	seed-registration-clinic	seed-registration-dentist-paolo-lim	5	780	1080	30	t	2026-11-28 08:18:24.749	2026-11-28 08:18:24.749
seed-registration-rule-paolo-lim-6-540	seed-registration-clinic	seed-registration-dentist-paolo-lim	6	540	720	30	t	2026-11-28 08:18:24.75	2026-11-28 08:18:24.75
seed-registration-rule-paolo-lim-6-780	seed-registration-clinic	seed-registration-dentist-paolo-lim	6	780	1080	30	t	2026-11-28 08:18:24.752	2026-11-28 08:18:24.752
a5be0308-406c-4c73-a83f-b420f6212f0b	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	6	780	1080	30	t	2026-11-28 08:26:59.158	2026-11-28 08:26:59.158
bf27c86f-3751-479f-a220-16cb2ba99b2f	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	1	540	720	30	t	2026-11-30 02:56:27.237	2026-11-30 02:56:27.237
34c9a276-bece-45fb-8cbe-fbae08aa2d7a	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	1	780	1080	30	t	2026-11-30 02:56:27.24	2026-11-30 02:56:27.24
a4d17bf3-ffdb-4142-961f-cbe8bd3ae9d7	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	2	540	720	30	t	2026-11-30 02:56:27.241	2026-11-30 02:56:27.241
1ca8a3e4-c0ec-483e-9005-f5e49d2751a9	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	2	780	1080	30	t	2026-11-30 02:56:27.243	2026-11-30 02:56:27.243
36679ddf-1af8-4530-a022-e5e147ba66a7	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	3	540	720	30	t	2026-11-30 02:56:27.244	2026-11-30 02:56:27.244
73205d4d-6d18-4887-8991-5a1371e28074	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	3	780	1080	30	t	2026-11-30 02:56:27.246	2026-11-30 02:56:27.246
2fffc295-4fe4-4293-b820-068fa8ff835c	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	4	540	720	30	t	2026-11-30 02:56:27.248	2026-11-30 02:56:27.248
5c2efac0-51a2-4df5-ab96-2eaa6bc2d9b8	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	4	780	1080	30	t	2026-11-30 02:56:27.25	2026-11-30 02:56:27.25
0e0ce16d-cd76-4ffb-96ec-e2ee207b2f5b	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	5	540	720	30	t	2026-11-30 02:56:27.251	2026-11-30 02:56:27.251
bfac153c-1e21-4e3a-9ce2-d054204fea81	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	5	780	1080	30	t	2026-11-30 02:56:27.252	2026-11-30 02:56:27.252
c73d4dee-b1c2-438c-aeb0-88ad32af2444	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	6	540	720	30	t	2026-11-30 02:56:27.254	2026-11-30 02:56:27.254
e1fde0c7-9122-4769-a4ad-20f833078e30	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	6	780	1080	30	t	2026-11-30 02:56:27.255	2026-11-30 02:56:27.255
e800528f-c101-4842-ac46-cfad614fb045	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	1	540	720	30	t	2026-11-30 02:56:27.257	2026-11-30 02:56:27.257
76b48d2d-d1dd-4f6a-8445-c20cdab5a6c8	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	1	780	1080	30	t	2026-11-30 02:56:27.259	2026-11-30 02:56:27.259
73869294-fe09-4ab7-b136-db869239445d	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	2	540	720	30	t	2026-11-30 02:56:27.261	2026-11-30 02:56:27.261
79c6b64b-ab5f-4501-a4e3-044bf0974ca7	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	2	780	1080	30	t	2026-11-30 02:56:27.262	2026-11-30 02:56:27.262
eba8ed87-94e3-4df8-b0fe-c1df4cd5fe57	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	3	540	720	30	t	2026-11-30 02:56:27.264	2026-11-30 02:56:27.264
00e1da75-4291-4d0e-be61-b42c177bc19f	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	3	780	1080	30	t	2026-11-30 02:56:27.265	2026-11-30 02:56:27.265
c309001e-27c8-403f-b7aa-04eb96a78dcf	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	4	540	720	30	t	2026-11-30 02:56:27.267	2026-11-30 02:56:27.267
da03d00b-202f-4834-90c4-3398a16392dc	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	4	780	1080	30	t	2026-11-30 02:56:27.269	2026-11-30 02:56:27.269
dcd5256f-6502-45ec-87c3-8e8f90ca85c7	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	5	540	720	30	t	2026-11-30 02:56:27.27	2026-11-30 02:56:27.27
f13d1939-9881-47d7-ab38-aebf5a2afb3f	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	5	780	1080	30	t	2026-11-30 02:56:27.272	2026-11-30 02:56:27.272
3c51a190-1500-46b6-a0ce-be776ae0143d	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	6	540	720	30	t	2026-11-30 02:56:27.273	2026-11-30 02:56:27.273
efe505ce-2d7e-4627-9df8-c3ab95b8eb00	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	6	780	1080	30	t	2026-11-30 02:56:27.274	2026-11-30 02:56:27.274
b1c7b07f-f916-4cf8-a2ae-fee549c4549f	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	1	540	720	30	t	2026-11-30 03:52:54.128	2026-11-30 03:52:54.128
1d50ca63-2ce6-42dd-aeb9-35f5237fc870	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	1	780	1080	30	t	2026-11-30 03:52:54.129	2026-11-30 03:52:54.129
72c66a79-d87c-434f-a5c5-9938375e33a4	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	2	540	720	30	t	2026-11-30 03:52:54.13	2026-11-30 03:52:54.13
ab52871a-f184-468b-a41a-efb177c3dc89	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	2	780	1080	30	t	2026-11-30 03:52:54.132	2026-11-30 03:52:54.132
3f02d844-82dc-4260-b72b-dfe8e4798076	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	3	540	720	30	t	2026-11-30 03:52:54.133	2026-11-30 03:52:54.133
c8fce4ff-b85e-4796-9b96-86a57726985c	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	3	780	1080	30	t	2026-11-30 03:52:54.134	2026-11-30 03:52:54.134
3f5a25c2-64a6-4273-aa8c-e7476d4b4888	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	4	540	720	30	t	2026-11-30 03:52:54.135	2026-11-30 03:52:54.135
9cfb95cc-06eb-4e72-8826-f5280afaf997	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	4	780	1080	30	t	2026-11-30 03:52:54.136	2026-11-30 03:52:54.136
fa3dc1be-1e7f-4f1c-a768-314dcf920fba	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	5	540	720	30	t	2026-11-30 03:52:54.137	2026-11-30 03:52:54.137
499c541e-9ffb-40da-a5c3-6779029a1f02	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	5	780	1080	30	t	2026-11-30 03:52:54.138	2026-11-30 03:52:54.138
8c79343b-2a1d-4364-8c1a-fbcc629fd7fa	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	6	540	720	30	t	2026-11-30 03:52:54.139	2026-11-30 03:52:54.139
704c929b-1fce-44f0-8f1f-de2241d52836	f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	6	780	1080	30	t	2026-11-30 03:52:54.141	2026-11-30 03:52:54.141
459bca65-7520-465d-b4b8-45c2af14525d	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	1	540	720	30	t	2026-11-30 03:52:54.142	2026-11-30 03:52:54.142
8624b9bb-3484-43ea-856e-ea6a4e2b91e2	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	1	780	1080	30	t	2026-11-30 03:52:54.144	2026-11-30 03:52:54.144
3066d079-b4f6-4d38-8551-d8375a5da708	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	2	540	720	30	t	2026-11-30 03:52:54.145	2026-11-30 03:52:54.145
5d092bdd-b1b9-4222-8bc4-62bf81c8abcf	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	2	780	1080	30	t	2026-11-30 03:52:54.147	2026-11-30 03:52:54.147
31315d3c-5135-4c8a-aa95-2818225297f5	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	3	540	720	30	t	2026-11-30 03:52:54.148	2026-11-30 03:52:54.148
832a1c5f-bb4c-4793-984b-f2f06547597c	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	3	780	1080	30	t	2026-11-30 03:52:54.15	2026-11-30 03:52:54.15
87397f10-cef5-4756-a176-0bb09b62cb77	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	4	540	720	30	t	2026-11-30 03:52:54.152	2026-11-30 03:52:54.152
4d4b6ba3-c62c-4048-a743-1a319252aaee	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	4	780	1080	30	t	2026-11-30 03:52:54.153	2026-11-30 03:52:54.153
c4bd251a-f816-4281-9a12-02dc8cbc674b	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	5	540	720	30	t	2026-11-30 03:52:54.155	2026-11-30 03:52:54.155
a108cadb-6a3e-4565-9ef4-374fe642a9a1	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	5	780	1080	30	t	2026-11-30 03:52:54.157	2026-11-30 03:52:54.157
1737aebb-f9d7-4bd4-8026-003af91e01e8	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	6	540	720	30	t	2026-11-30 03:52:54.158	2026-11-30 03:52:54.158
6e4f4703-ba21-47ea-b117-af56017dcac8	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	6	780	1080	30	t	2026-11-30 03:52:54.16	2026-11-30 03:52:54.16
80be0ede-d1a8-4ef5-8034-6c7f76eabff0	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	1	540	720	30	t	2026-11-30 03:53:18.819	2026-11-30 03:53:18.819
22c062f0-b5c9-4c55-b7f9-caa1c43fbd54	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	1	780	1080	30	t	2026-11-30 03:53:18.821	2026-11-30 03:53:18.821
325353a2-223d-45d6-88d5-14593bb64568	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	2	540	720	30	t	2026-11-30 03:53:18.822	2026-11-30 03:53:18.822
5e61dc83-e88a-4db1-9a7a-8e9727c23284	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	2	780	1080	30	t	2026-11-30 03:53:18.824	2026-11-30 03:53:18.824
0b04542e-2cfd-4b3d-946c-a7f7878c9c63	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	3	540	720	30	t	2026-11-30 03:53:18.826	2026-11-30 03:53:18.826
50e14371-decc-4ff4-94cb-c2a25dca4937	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	3	780	1080	30	t	2026-11-30 03:53:18.828	2026-11-30 03:53:18.828
d84ea5f6-45de-4f87-b849-6f433e8b8fab	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	4	540	720	30	t	2026-11-30 03:53:18.829	2026-11-30 03:53:18.829
31897fb4-7d21-44af-b80a-801cc53fb765	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	4	780	1080	30	t	2026-11-30 03:53:18.831	2026-11-30 03:53:18.831
7aa0ebe7-d25e-437a-9538-e18187c359bd	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	5	540	720	30	t	2026-11-30 03:53:18.833	2026-11-30 03:53:18.833
2536407d-e167-4e24-83ae-c64d55b1585c	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	5	780	1080	30	t	2026-11-30 03:53:18.835	2026-11-30 03:53:18.835
3418771b-c665-42af-b05c-b67902107de2	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	6	540	720	30	t	2026-11-30 03:53:18.837	2026-11-30 03:53:18.837
b0d4e19a-49e2-45c8-8ddc-d73860ecda22	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	6	780	1080	30	t	2026-11-30 03:53:18.839	2026-11-30 03:53:18.839
d5ba2e49-d7d7-4163-a425-11618aef7170	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	1	540	720	30	t	2026-11-30 03:53:18.841	2026-11-30 03:53:18.841
065a826d-9f5c-4272-a068-db111b4accae	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	1	780	1080	30	t	2026-11-30 03:53:18.843	2026-11-30 03:53:18.843
f60c500f-14f1-4e7d-be21-c3b6d7f73bac	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	2	540	720	30	t	2026-11-30 03:53:18.844	2026-11-30 03:53:18.844
6ae99067-88fe-456f-9ed2-2b525d3af1ab	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	2	780	1080	30	t	2026-11-30 03:53:18.845	2026-11-30 03:53:18.845
531ca81f-6d75-49a7-9c96-46e21224ee21	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	3	540	720	30	t	2026-11-30 03:53:18.847	2026-11-30 03:53:18.847
580e4b1b-960b-4f2f-884f-7261cd0b35aa	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	3	780	1080	30	t	2026-11-30 03:53:18.848	2026-11-30 03:53:18.848
3de7e800-067c-4d8a-afca-b5d96b9c9126	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	4	540	720	30	t	2026-11-30 03:53:18.849	2026-11-30 03:53:18.849
c3746bc9-70d9-44c6-91fb-d36ea4a91f4b	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	4	780	1080	30	t	2026-11-30 03:53:18.85	2026-11-30 03:53:18.85
a7082a50-a95a-4d7e-a0fe-f6176ae86dc8	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	5	540	720	30	t	2026-11-30 03:53:18.852	2026-11-30 03:53:18.852
1da3ae78-4b9b-4e01-9095-4a80d2bc2fd6	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	5	780	1080	30	t	2026-11-30 03:53:18.853	2026-11-30 03:53:18.853
eb45d40d-3f50-4a47-83cf-b9654fbef030	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	6	540	720	30	t	2026-11-30 03:53:18.855	2026-11-30 03:53:18.855
a1c6443e-e730-4837-84cc-434f70750fc8	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	6	780	1080	30	t	2026-11-30 03:53:18.857	2026-11-30 03:53:18.857
914f3c7c-42aa-456e-ac65-bb7d0ac065d5	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	1	540	720	30	t	2026-11-30 03:58:33.722	2026-11-30 03:58:33.722
4cf3519c-dc48-4796-8106-b727196bc3f8	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	1	780	1080	30	t	2026-11-30 03:58:33.724	2026-11-30 03:58:33.724
1b024a73-f840-4440-b6c5-102fe05059e7	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	2	540	720	30	t	2026-11-30 03:58:33.726	2026-11-30 03:58:33.726
d50b609f-f7d2-43c4-897f-3f6011d4a378	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	2	780	1080	30	t	2026-11-30 03:58:33.727	2026-11-30 03:58:33.727
32c880f2-703f-4c4a-bf3d-e0d5f000b4fe	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	3	540	720	30	t	2026-11-30 03:58:33.729	2026-11-30 03:58:33.729
5f539e30-17a3-4a23-9001-73ec3f905937	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	3	780	1080	30	t	2026-11-30 03:58:33.731	2026-11-30 03:58:33.731
5f13d372-2078-45ff-951f-5e574b262c83	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	4	540	720	30	t	2026-11-30 03:58:33.732	2026-11-30 03:58:33.732
df3a9a86-800b-4ae8-a80b-ec616f6c3d0d	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	4	780	1080	30	t	2026-11-30 03:58:33.733	2026-11-30 03:58:33.733
a183c81a-41dd-4669-9a28-a744946f749b	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	5	540	720	30	t	2026-11-30 03:58:33.737	2026-11-30 03:58:33.737
8d1fe3e2-1223-4313-880c-8a2d69f21ad3	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	5	780	1080	30	t	2026-11-30 03:58:33.738	2026-11-30 03:58:33.738
d0784c7e-93d8-43eb-975d-a30dde2754aa	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	6	540	720	30	t	2026-11-30 03:58:33.74	2026-11-30 03:58:33.74
0a5267aa-738e-4f45-a7f1-069752d23991	977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	6	780	1080	30	t	2026-11-30 03:58:33.741	2026-11-30 03:58:33.741
0e672b4a-4fe7-4069-8d79-39060ebada53	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	1	540	720	30	t	2026-11-30 03:58:33.745	2026-11-30 03:58:33.745
b84bf905-4383-44a7-8fb9-afc75f9f5a3b	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	1	780	1080	30	t	2026-11-30 03:58:33.747	2026-11-30 03:58:33.747
1b5e954f-a355-4fa0-ab96-37613cd358a1	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	2	540	720	30	t	2026-11-30 03:58:33.749	2026-11-30 03:58:33.749
b91d85f1-b3da-4f6c-963f-af936d85f4a9	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	2	780	1080	30	t	2026-11-30 03:58:33.751	2026-11-30 03:58:33.751
b308f78e-2657-431d-9811-4c0591f65e0f	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	3	540	720	30	t	2026-11-30 03:58:33.753	2026-11-30 03:58:33.753
c678db29-08c9-4479-acda-98d1a2c04c45	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	3	780	1080	30	t	2026-11-30 03:58:33.755	2026-11-30 03:58:33.755
8aae51f6-e3b0-4378-81a9-60dd45ece2c5	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	4	540	720	30	t	2026-11-30 03:58:33.757	2026-11-30 03:58:33.757
62930923-d0c2-44ab-8c2d-019cc5268b43	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	4	780	1080	30	t	2026-11-30 03:58:33.759	2026-11-30 03:58:33.759
c43d26c4-44de-449d-840a-41e49c610e78	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	5	540	720	30	t	2026-11-30 03:58:33.76	2026-11-30 03:58:33.76
7ed91186-a475-4607-b600-cc9201a30acf	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	5	780	1080	30	t	2026-11-30 03:58:33.763	2026-11-30 03:58:33.763
341007dc-db66-4e07-afe1-1c1c5c34814d	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	6	540	720	30	t	2026-11-30 03:58:33.766	2026-11-30 03:58:33.766
c64e0b05-9921-4dfe-bb7e-ca64829054d5	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	6	780	1080	30	t	2026-11-30 03:58:33.767	2026-11-30 03:58:33.767
cc72ad67-dc4b-4648-b402-65c0d1cf4349	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	1	540	720	30	t	2026-11-30 06:17:56.115	2026-11-30 06:17:56.115
f14a59e5-225e-4d2b-9cd6-7636f75b73a1	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	1	780	1080	30	t	2026-11-30 06:17:56.161	2026-11-30 06:17:56.161
ce9089f8-6f0b-480f-a4ae-800de608e584	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	2	540	720	30	t	2026-11-30 06:17:56.162	2026-11-30 06:17:56.162
a2024ffb-68ff-466b-9831-4af63ca213f7	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	2	780	1080	30	t	2026-11-30 06:17:56.164	2026-11-30 06:17:56.164
425c9d4b-f318-4e62-9136-9abcaa9e050c	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	3	540	720	30	t	2026-11-30 06:17:56.165	2026-11-30 06:17:56.165
ab9a912f-7364-4927-a80a-6866efaa48e5	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	3	780	1080	30	t	2026-11-30 06:17:56.166	2026-11-30 06:17:56.166
9dd99da9-85fa-411b-b0a3-6466074cb421	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	4	540	720	30	t	2026-11-30 06:17:56.168	2026-11-30 06:17:56.168
eeb018bd-6969-46ed-b6cb-3fbe43d7f55e	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	4	780	1080	30	t	2026-11-30 06:17:56.17	2026-11-30 06:17:56.17
1d495687-751e-4ba0-b3d5-1eec02a10327	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	5	540	720	30	t	2026-11-30 06:17:56.172	2026-11-30 06:17:56.172
33f2c3c4-9e38-4a05-9e7c-fa96245dc0db	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	5	780	1080	30	t	2026-11-30 06:17:56.174	2026-11-30 06:17:56.174
fe0fb211-f7d5-4ae2-9688-2125f93a93d7	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	6	540	720	30	t	2026-11-30 06:17:56.176	2026-11-30 06:17:56.176
70660374-6da4-434e-b4a1-f9adf72aedea	83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	6	780	1080	30	t	2026-11-30 06:17:56.177	2026-11-30 06:17:56.177
0143ff2a-e476-4970-a494-6ccd000acc09	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	1	540	720	30	t	2026-11-30 06:17:56.178	2026-11-30 06:17:56.178
aa451118-20fd-416d-9d82-6d80084f2d35	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	1	780	1080	30	t	2026-11-30 06:17:56.179	2026-11-30 06:17:56.179
723a6fc9-6d31-4871-8241-0e14d3990fab	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	2	540	720	30	t	2026-11-30 06:17:56.18	2026-11-30 06:17:56.18
439415a9-ef8e-4191-9a05-8ce8971aba86	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	2	780	1080	30	t	2026-11-30 06:17:56.182	2026-11-30 06:17:56.182
8cb32b1a-bbde-4d7a-96a4-ea1238d3657a	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	3	540	720	30	t	2026-11-30 06:17:56.183	2026-11-30 06:17:56.183
e2bd9440-e5c8-42b8-9e6e-df02416d748e	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	3	780	1080	30	t	2026-11-30 06:17:56.185	2026-11-30 06:17:56.185
ffe3c41f-2ce6-4de0-aac6-de9f6a83a839	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	4	540	720	30	t	2026-11-30 06:17:56.186	2026-11-30 06:17:56.186
222b0021-7cb0-4306-80ee-626b309c5287	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	4	780	1080	30	t	2026-11-30 06:17:56.187	2026-11-30 06:17:56.187
cbdafd36-d92e-4ce6-b2a7-96d263a88a6f	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	5	540	720	30	t	2026-11-30 06:17:56.188	2026-11-30 06:17:56.188
69734e5b-f57c-4ea4-aaff-3731616ca027	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	5	780	1080	30	t	2026-11-30 06:17:56.264	2026-11-30 06:17:56.264
a542e20c-b4fd-430b-a688-7b75c0dfa169	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	6	540	720	30	t	2026-11-30 06:17:56.265	2026-11-30 06:17:56.265
64d16fb2-9a64-4df6-b2da-518079335a92	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	6	780	1080	30	t	2026-11-30 06:17:56.266	2026-11-30 06:17:56.266
\.


--
-- Data for Name: clinic; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.clinic (id, slug, name, timezone, "isActive", "createdAt", "updatedAt", "cancellationNoticeMinutes", "isDemoTemplate") FROM stdin;
seed-core-clinic	seed-toothtrackr-demo	ToothTrackr Demo Clinic	Asia/Manila	t	2026-11-28 04:27:06.807	2026-11-28 04:27:06.807	1440	t
f244639d-8b8f-4f48-a548-611bb0acd4bf	demo-f244639d-8b8f-4f48-a548-611bb0acd4bf	ToothTrackr Demo Clinic	Asia/Manila	t	2026-11-30 03:52:54.083	2026-11-30 03:52:54.083	1440	f
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	demo-0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ToothTrackr Demo Clinic	Asia/Manila	t	2026-11-30 03:53:18.762	2026-11-30 03:53:18.762	1440	f
seed-registration-clinic	seed-registration-clinic	ToothTrackr Dental Clinic	Asia/Manila	t	2026-11-28 08:18:24.661	2026-11-28 08:18:24.661	1440	f
977d92e1-3eb3-4f76-852c-f188c3948894	demo-977d92e1-3eb3-4f76-852c-f188c3948894	ToothTrackr Demo Clinic	Asia/Manila	t	2026-11-30 03:58:33.677	2026-11-30 03:58:33.677	1440	f
e96c3675-a06f-421d-a863-2157ccfe4bdb	demo-e96c3675-a06f-421d-a863-2157ccfe4bdb	ToothTrackr Demo Clinic	Asia/Manila	t	2026-11-28 08:25:39.411	2026-11-28 08:25:39.411	1440	f
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	demo-2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	ToothTrackr Demo Clinic	Asia/Manila	t	2026-11-28 08:26:59.018	2026-11-28 08:26:59.018	1440	f
83c255dd-b031-4b74-b159-8875d140728c	demo-83c255dd-b031-4b74-b159-8875d140728c	ToothTrackr Demo Clinic	Asia/Manila	t	2026-11-30 06:17:56.017	2026-11-30 06:17:56.017	1440	f
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	demo-33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	ToothTrackr Demo Clinic	Asia/Manila	t	2026-11-30 02:56:27.195	2026-11-30 02:56:27.195	1440	f
\.


--
-- Data for Name: clinical_audit; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.clinical_audit (id, "clinicId", "patientId", "visitId", version, action, "actorSource", "recordedAt") FROM stdin;
seed-core-clinical-audit-filling	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-filling	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-07-01 07:00:00+07
seed-core-clinical-audit-cleaning	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-cleaning	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-10-14 03:45:00+07
9cb56564-dc87-4db4-a11b-f7abfbca9eb1	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
48ec8499-e565-4185-a1b8-9eabee70873c	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	53e6bab3-805d-4236-8f97-82be544df662	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
2bccf6fe-f58a-4836-96ed-8ab03db0dbc9	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14ade72b-9fce-499d-b0c3-46e2717b9b11	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
22dfcd51-4168-478a-a2b9-5c403f87ddb7	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
648c2c0a-f4c0-4188-aeed-1e5135bb4248	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	fb212a27-f671-4188-bd00-8188fb8c06bb	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
3edd2752-8bfa-4f61-86e2-67d44724f14d	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	6dde6ea7-cc74-4a1e-a66f-6f259488d018	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
dfa4ee76-0e74-4501-83a0-0b20965f0cf4	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	c9d89cc5-1302-44b4-b51a-9e8779be3779	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
8de0cab6-8135-4f53-b238-6b6ad4d47529	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	63ba4211-f2d4-47cf-af6d-78c8a28181c3	1	SEEDED_SYNTHETIC_VISIT	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
\.


--
-- Data for Name: clinical_payment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.clinical_payment (id, "clinicId", "patientId", "visitId", status, "amountMinor", currency, method, "settledAt", "isSynthetic", source) FROM stdin;
seed-core-payment-filling	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-filling	SETTLED	180000	PHP	DEMO_CASH	2026-07-01 07:00:00+07	t	synthetic-clinical-seed:v1
seed-core-payment-cleaning	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-cleaning	PENDING	200000	PHP	DEMO_CASH	\N	t	synthetic-clinical-seed:v1
fb937c80-750d-4d78-98dc-7b46fe03d38a	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	SETTLED	180000	PHP	DEMO_CASH	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
668ed1c5-6363-4ce5-b668-baf192d55b2b	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	53e6bab3-805d-4236-8f97-82be544df662	PENDING	200000	PHP	DEMO_CASH	\N	t	synthetic-clinical-seed:v1
41c02735-7efd-4cbb-bfe6-8a078de8fb25	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14ade72b-9fce-499d-b0c3-46e2717b9b11	SETTLED	180000	PHP	DEMO_CASH	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
3c55f163-b48b-42d1-b016-799f7c1bc19b	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	PENDING	200000	PHP	DEMO_CASH	\N	t	synthetic-clinical-seed:v1
fabd02f1-c390-4c40-a3dd-11a09790a1a0	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	fb212a27-f671-4188-bd00-8188fb8c06bb	SETTLED	180000	PHP	DEMO_CASH	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
612744ab-b192-4d53-b6ed-24ed2e7d443e	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	6dde6ea7-cc74-4a1e-a66f-6f259488d018	PENDING	200000	PHP	DEMO_CASH	\N	t	synthetic-clinical-seed:v1
5c4a56cf-3828-4df9-b955-7139c54313fa	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	c9d89cc5-1302-44b4-b51a-9e8779be3779	SETTLED	180000	PHP	DEMO_CASH	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
2a933c54-7fb3-441f-bb49-5efe9e2b5f9b	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	63ba4211-f2d4-47cf-af6d-78c8a28181c3	PENDING	200000	PHP	DEMO_CASH	\N	t	synthetic-clinical-seed:v1
\.


--
-- Data for Name: clinical_receipt; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.clinical_receipt (id, "clinicId", "patientId", "visitId", "paymentId", number, "amountMinor", currency, "issuedAt", "isSynthetic", source) FROM stdin;
seed-core-receipt-filling	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-filling	seed-core-payment-filling	SYNTHETIC-DEMO-FILLING-001	180000	PHP	2026-07-01 07:00:00+07	t	synthetic-clinical-seed:v1
436ecf33-8cd5-4990-9410-5d8fecc886fe	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	fb937c80-750d-4d78-98dc-7b46fe03d38a	SYNTHETIC-DEMO-ca8b7c37-520f-4b9d-a21a-0e88902ba40b	180000	PHP	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
ffcef9a1-e0c0-4f29-b7a6-30298d3a07fc	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14ade72b-9fce-499d-b0c3-46e2717b9b11	41c02735-7efd-4cbb-bfe6-8a078de8fb25	SYNTHETIC-DEMO-f2c36f84-3659-4168-be42-1b8f43f93321	180000	PHP	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
507867eb-270b-47eb-b1ec-43b7f496e614	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	fb212a27-f671-4188-bd00-8188fb8c06bb	fabd02f1-c390-4c40-a3dd-11a09790a1a0	SYNTHETIC-DEMO-78129597-2c78-4177-86a4-08ac20f1ceda	180000	PHP	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
9c96a563-4d6c-4f4e-ab45-88ee83f1cc6e	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	c9d89cc5-1302-44b4-b51a-9e8779be3779	5c4a56cf-3828-4df9-b955-7139c54313fa	SYNTHETIC-DEMO-8e834ef3-b050-46ac-aaa5-91d1e3729334	180000	PHP	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
\.


--
-- Data for Name: clinical_treatment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.clinical_treatment (id, "clinicId", "patientId", "visitId", "toothRecordId", title, description, quantity, "unitPriceMinor", "amountMinor") FROM stdin;
seed-core-treatment-filling	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-filling	seed-core-tooth-26	Composite filling (1 surface)	Synthetic treatment item	1	150000	150000
seed-core-treatment-anesthetic	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-filling	seed-core-tooth-26	Local anesthetic	Synthetic treatment item	1	30000	30000
seed-core-treatment-cleaning	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-cleaning	\N	Cleaning and polish	Synthetic treatment item	1	120000	120000
seed-core-treatment-examination	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-cleaning	\N	Dental examination	Synthetic treatment item	1	80000	80000
c5fd7662-4cf3-48b0-9c43-86f927de0d38	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	b135b405-0ea5-4a88-b7d5-3a42f7f894b1	Composite filling (1 surface)	Synthetic treatment item	1	150000	150000
fd1bfcfd-b2b7-4141-b32a-85c8adc68973	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	b135b405-0ea5-4a88-b7d5-3a42f7f894b1	Local anesthetic	Synthetic treatment item	1	30000	30000
7fabb854-a232-4cb3-bc8e-dcd7223f6907	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	53e6bab3-805d-4236-8f97-82be544df662	\N	Cleaning and polish	Synthetic treatment item	1	120000	120000
823c39af-f045-47a0-9d13-2941d399c863	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	53e6bab3-805d-4236-8f97-82be544df662	\N	Dental examination	Synthetic treatment item	1	80000	80000
df3827f2-259d-4dd0-b2cd-0d2a4dd0bbd6	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14ade72b-9fce-499d-b0c3-46e2717b9b11	1af74b60-1fa8-432a-84d7-512398b6d8e8	Composite filling (1 surface)	Synthetic treatment item	1	150000	150000
ebc3272f-a0b4-47b2-a2f6-6a6cbd5fd919	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14ade72b-9fce-499d-b0c3-46e2717b9b11	1af74b60-1fa8-432a-84d7-512398b6d8e8	Local anesthetic	Synthetic treatment item	1	30000	30000
dc1e68d2-40b0-4ea7-af84-241b3b02da11	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	\N	Cleaning and polish	Synthetic treatment item	1	120000	120000
b2897b96-bd90-4c93-a306-06be0b03d557	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	\N	Dental examination	Synthetic treatment item	1	80000	80000
2a1b5a7a-b529-4cc6-ae54-b84866462b60	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	fb212a27-f671-4188-bd00-8188fb8c06bb	b3e0c4f5-5581-45b3-9ef6-c047dc01f288	Composite filling (1 surface)	Synthetic treatment item	1	150000	150000
621d5222-82cc-448b-9295-1cd047bce8f5	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	fb212a27-f671-4188-bd00-8188fb8c06bb	b3e0c4f5-5581-45b3-9ef6-c047dc01f288	Local anesthetic	Synthetic treatment item	1	30000	30000
b241db3d-ee36-4de2-add4-ecb16d39aef7	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	6dde6ea7-cc74-4a1e-a66f-6f259488d018	\N	Cleaning and polish	Synthetic treatment item	1	120000	120000
fe6148f0-12b8-46fd-98cb-7098c4a1581b	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	6dde6ea7-cc74-4a1e-a66f-6f259488d018	\N	Dental examination	Synthetic treatment item	1	80000	80000
c7ae7e15-7787-40a8-9e05-eebfaf4dc930	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	c9d89cc5-1302-44b4-b51a-9e8779be3779	5e5667dc-9165-4514-b580-7c499ebb2e9b	Composite filling (1 surface)	Synthetic treatment item	1	150000	150000
86d968ec-931b-4b20-88a4-830bfc5b7c29	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	c9d89cc5-1302-44b4-b51a-9e8779be3779	5e5667dc-9165-4514-b580-7c499ebb2e9b	Local anesthetic	Synthetic treatment item	1	30000	30000
2a88278c-8443-42ca-9552-fc6f94a90d5c	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	63ba4211-f2d4-47cf-af6d-78c8a28181c3	\N	Cleaning and polish	Synthetic treatment item	1	120000	120000
ca31ee35-d25e-4ca9-ab8b-ab8e03dc635f	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	63ba4211-f2d4-47cf-af6d-78c8a28181c3	\N	Dental examination	Synthetic treatment item	1	80000	80000
\.


--
-- Data for Name: demo_workspace; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.demo_workspace (id, "ownerUserId", "sessionId", "clinicId", "expiresAt", "lastResetAt", "createdAt", scenario) FROM stdin;
cmx2ofd8u000iw8ic0gljfaeq	c86c251f-b6fc-4e74-ad4d-70f7660376ed	\N	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	2026-12-01 02:44:27.572+07	2026-11-30 02:56:27.151+07	2026-11-30 02:56:27.342	PORTAL
cmx2qfynr001iw8ic40v9hmu7	26cb1233-09b8-4d5c-bf64-43dbdb718cec	\N	f244639d-8b8f-4f48-a548-611bb0acd4bf	2026-12-01 03:52:54.075+07	\N	2026-11-30 03:52:54.327	PORTAL
cmx2qghue0000k6ics0q59jtm	9ba8192e-6e26-4f02-854e-595055bfad59	\N	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	2026-12-01 03:53:18.724+07	\N	2026-11-30 03:53:19.19	PORTAL
cmx05b0s40007w8i5xd5da8e9	e4a98465-93ad-4b72-846c-03ab2b71f7a2	\N	e96c3675-a06f-421d-a863-2157ccfe4bdb	2026-11-29 08:25:18.953+07	2026-11-28 08:25:39.382+07	2026-11-28 08:25:39.509	PORTAL
cmx2qn8pb0005k6icza7kf19a	6b1af412-b7e7-43f0-aa80-423fe213a16c	\N	977d92e1-3eb3-4f76-852c-f188c3948894	2026-12-01 03:58:33.662+07	\N	2026-11-30 03:58:33.935	PORTAL
cmx2vmhel0006k6ic1b9cuaqd	8f94cb85-5b54-4b5a-affc-d07300fef7c3	Cn9b3muUfmRpgPCNLF3CAPvtxiMuamb4	83c255dd-b031-4b74-b159-8875d140728c	2026-12-01 06:17:55.968+07	\N	2026-11-30 06:17:56.637	PORTAL
cmx05cqau0008w8i583apy14w	8b3a046b-2f68-4016-9711-c634ad3899a9	\N	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	2026-11-29 08:26:58.996+07	\N	2026-11-28 08:26:59.238	PORTAL
\.


--
-- Data for Name: dentist; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.dentist (id, "clinicId", slug, name, "imageUrl", "isActive", "createdAt", "updatedAt") FROM stdin;
0cba1de1-055e-41c0-9d41-b8dd3042e9df	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	maria-santos	Dr. Maria Santos	\N	t	2026-11-30 02:56:27.202	2026-11-30 02:56:27.202
4c5fc761-9518-4af0-b933-426e17f56073	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-30 02:56:27.204	2026-11-30 02:56:27.204
seed-core-dentist-maria-santos	seed-core-clinic	maria-santos	Dr. Maria Santos	\N	t	2026-11-28 04:27:07.108	2026-11-28 04:27:07.108
seed-core-dentist-paolo-lim	seed-core-clinic	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-28 04:27:07.18	2026-11-28 04:27:07.18
221ce709-e6ab-4bee-8ce7-4c47680166d6	f244639d-8b8f-4f48-a548-611bb0acd4bf	maria-santos	Dr. Maria Santos	\N	t	2026-11-30 03:52:54.095	2026-11-30 03:52:54.095
5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	f244639d-8b8f-4f48-a548-611bb0acd4bf	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-30 03:52:54.097	2026-11-30 03:52:54.097
ca3abc0b-69ef-4e7e-be8b-b9a142840960	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	maria-santos	Dr. Maria Santos	\N	t	2026-11-30 03:53:18.775	2026-11-30 03:53:18.775
7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-30 03:53:18.777	2026-11-30 03:53:18.777
448f0afc-57c0-4e35-a296-5d0cddab7a5d	977d92e1-3eb3-4f76-852c-f188c3948894	maria-santos	Dr. Maria Santos	\N	t	2026-11-30 03:58:33.685	2026-11-30 03:58:33.685
0fca1bcb-3091-49d8-a111-a3b18fbeba2f	977d92e1-3eb3-4f76-852c-f188c3948894	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-30 03:58:33.687	2026-11-30 03:58:33.687
641faa2a-95c5-461c-96cd-095c6e6b6227	83c255dd-b031-4b74-b159-8875d140728c	maria-santos	Dr. Maria Santos	\N	t	2026-11-30 06:17:56.067	2026-11-30 06:17:56.067
4c740658-92ac-4ea9-add3-367fbf51e56d	83c255dd-b031-4b74-b159-8875d140728c	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-30 06:17:56.07	2026-11-30 06:17:56.07
seed-registration-dentist-maria-santos	seed-registration-clinic	maria-santos	Dr. Maria Santos	\N	t	2026-11-28 08:18:24.667	2026-11-28 08:18:24.667
seed-registration-dentist-paolo-lim	seed-registration-clinic	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-28 08:18:24.714	2026-11-28 08:18:24.714
e9593642-d27e-4927-a58d-0024c0d774e7	e96c3675-a06f-421d-a863-2157ccfe4bdb	maria-santos	Dr. Maria Santos	\N	t	2026-11-28 08:25:39.416	2026-11-28 08:25:39.416
ce0eda0c-44d3-4db3-b32f-91153205b7a4	e96c3675-a06f-421d-a863-2157ccfe4bdb	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-28 08:25:39.417	2026-11-28 08:25:39.417
8117c76f-6b8f-4eb1-9f76-f6f31125f78a	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	maria-santos	Dr. Maria Santos	\N	t	2026-11-28 08:26:59.037	2026-11-28 08:26:59.037
62925397-782e-449d-83a4-97abc5d3dbfd	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	paolo-lim	Dr. Paolo Lim	\N	t	2026-11-28 08:26:59.042	2026-11-28 08:26:59.042
\.


--
-- Data for Name: dentist_service; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.dentist_service ("clinicId", "dentistId", "serviceId", "createdAt") FROM stdin;
977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	1545aad5-9437-4cb4-bb5f-5e700cd69abc	2026-11-30 03:58:33.7
977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	394bfb3e-d475-47b8-9e57-976e44f71d53	2026-11-30 03:58:33.702
977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	5c032645-ce7a-408a-a629-4cac8223bb89	2026-11-30 03:58:33.704
977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	8c82c766-6833-4668-921a-b9297d95629f	2026-11-30 03:58:33.705
seed-core-clinic	seed-core-dentist-maria-santos	seed-core-service-checkup	2026-11-28 04:27:07.122
seed-core-clinic	seed-core-dentist-maria-santos	seed-core-service-cleaning	2026-11-28 04:27:07.128
seed-core-clinic	seed-core-dentist-maria-santos	seed-core-service-filling	2026-11-28 04:27:07.132
seed-core-clinic	seed-core-dentist-maria-santos	seed-core-service-whitening	2026-11-28 04:27:07.136
seed-core-clinic	seed-core-dentist-maria-santos	seed-core-service-braces	2026-11-28 04:27:07.142
seed-core-clinic	seed-core-dentist-maria-santos	seed-core-service-pain	2026-11-28 04:27:07.149
seed-core-clinic	seed-core-dentist-paolo-lim	seed-core-service-checkup	2026-11-28 04:27:07.184
seed-core-clinic	seed-core-dentist-paolo-lim	seed-core-service-cleaning	2026-11-28 04:27:07.189
seed-core-clinic	seed-core-dentist-paolo-lim	seed-core-service-filling	2026-11-28 04:27:07.193
seed-core-clinic	seed-core-dentist-paolo-lim	seed-core-service-whitening	2026-11-28 04:27:07.197
seed-core-clinic	seed-core-dentist-paolo-lim	seed-core-service-braces	2026-11-28 04:27:07.202
seed-core-clinic	seed-core-dentist-paolo-lim	seed-core-service-pain	2026-11-28 04:27:07.205
977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	b60cc893-209c-42b0-9109-a3ae8e2fdcb2	2026-11-30 03:58:33.706
977d92e1-3eb3-4f76-852c-f188c3948894	448f0afc-57c0-4e35-a296-5d0cddab7a5d	fdd80746-cad3-4fd1-babb-db403fe30c7a	2026-11-30 03:58:33.708
977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	1545aad5-9437-4cb4-bb5f-5e700cd69abc	2026-11-30 03:58:33.709
977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	394bfb3e-d475-47b8-9e57-976e44f71d53	2026-11-30 03:58:33.711
977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	5c032645-ce7a-408a-a629-4cac8223bb89	2026-11-30 03:58:33.712
977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	8c82c766-6833-4668-921a-b9297d95629f	2026-11-30 03:58:33.714
977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	b60cc893-209c-42b0-9109-a3ae8e2fdcb2	2026-11-30 03:58:33.717
977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	fdd80746-cad3-4fd1-babb-db403fe30c7a	2026-11-30 03:58:33.718
seed-registration-clinic	seed-registration-dentist-maria-santos	seed-registration-service-checkup	2026-11-28 08:18:24.672
seed-registration-clinic	seed-registration-dentist-maria-santos	seed-registration-service-cleaning	2026-11-28 08:18:24.679
seed-registration-clinic	seed-registration-dentist-maria-santos	seed-registration-service-filling	2026-11-28 08:18:24.683
seed-registration-clinic	seed-registration-dentist-maria-santos	seed-registration-service-whitening	2026-11-28 08:18:24.686
seed-registration-clinic	seed-registration-dentist-maria-santos	seed-registration-service-braces	2026-11-28 08:18:24.69
seed-registration-clinic	seed-registration-dentist-maria-santos	seed-registration-service-pain	2026-11-28 08:18:24.693
seed-registration-clinic	seed-registration-dentist-paolo-lim	seed-registration-service-checkup	2026-11-28 08:18:24.717
seed-registration-clinic	seed-registration-dentist-paolo-lim	seed-registration-service-cleaning	2026-11-28 08:18:24.719
seed-registration-clinic	seed-registration-dentist-paolo-lim	seed-registration-service-filling	2026-11-28 08:18:24.723
seed-registration-clinic	seed-registration-dentist-paolo-lim	seed-registration-service-whitening	2026-11-28 08:18:24.726
seed-registration-clinic	seed-registration-dentist-paolo-lim	seed-registration-service-braces	2026-11-28 08:18:24.728
seed-registration-clinic	seed-registration-dentist-paolo-lim	seed-registration-service-pain	2026-11-28 08:18:24.731
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	038a1171-a6ee-4d63-a51c-b5bd0c6d3f71	2026-11-30 02:56:27.231
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	d00c75ac-0b9a-4a83-a7f7-8afcf1532471	2026-11-30 02:56:27.232
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	24dbbaf6-a71a-4c0d-bb68-dc020f238554	2026-11-30 02:56:27.232
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	dbefb196-8fcd-4b2b-8f9c-79da1496e93a	2026-11-30 02:56:27.233
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	842270f2-ec54-40d7-be9b-52ad8bb434b6	2026-11-30 02:56:27.234
83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	ca3d7df1-6060-4979-a8bb-a026ddb0708c	2026-11-30 06:17:56.087
83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	76e2e681-f795-4927-be49-7b3bbeb59375	2026-11-30 06:17:56.09
83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	827bcd93-d3b7-4b0d-b1f2-618da2248f2f	2026-11-30 06:17:56.092
83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	e183abba-e1a7-49ea-b197-493282c5ed6e	2026-11-30 06:17:56.093
83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	5ac041b6-ef3d-40f0-8e7a-bd37321433ca	2026-11-30 06:17:56.095
83c255dd-b031-4b74-b159-8875d140728c	641faa2a-95c5-461c-96cd-095c6e6b6227	f76c57ac-65e8-45e0-a4b7-b13d07fc77aa	2026-11-30 06:17:56.096
83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	ca3d7df1-6060-4979-a8bb-a026ddb0708c	2026-11-30 06:17:56.098
83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	76e2e681-f795-4927-be49-7b3bbeb59375	2026-11-30 06:17:56.099
83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	827bcd93-d3b7-4b0d-b1f2-618da2248f2f	2026-11-30 06:17:56.1
83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	e183abba-e1a7-49ea-b197-493282c5ed6e	2026-11-30 06:17:56.101
83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	5ac041b6-ef3d-40f0-8e7a-bd37321433ca	2026-11-30 06:17:56.103
83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	f76c57ac-65e8-45e0-a4b7-b13d07fc77aa	2026-11-30 06:17:56.104
e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	4400bd08-8fa2-4013-bc4f-20274f98daf0	2026-11-28 08:25:39.428
e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	0c41084f-2e5c-4f4f-92b3-6884329648bc	2026-11-28 08:25:39.429
e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	c9ab6ccb-67b0-4447-a628-c04f1c02adb6	2026-11-28 08:25:39.43
e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	03e00237-c6f6-4ba8-bf14-e950b218f6db	2026-11-28 08:25:39.431
e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	096db0e3-0182-4c6d-8446-352f1bd127be	2026-11-28 08:25:39.436
e96c3675-a06f-421d-a863-2157ccfe4bdb	e9593642-d27e-4927-a58d-0024c0d774e7	e27e4c31-792e-46b4-81bf-e2bdbddf5f2b	2026-11-28 08:25:39.438
e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	4400bd08-8fa2-4013-bc4f-20274f98daf0	2026-11-28 08:25:39.438
e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	0c41084f-2e5c-4f4f-92b3-6884329648bc	2026-11-28 08:25:39.439
e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	c9ab6ccb-67b0-4447-a628-c04f1c02adb6	2026-11-28 08:25:39.441
e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	03e00237-c6f6-4ba8-bf14-e950b218f6db	2026-11-28 08:25:39.443
e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	096db0e3-0182-4c6d-8446-352f1bd127be	2026-11-28 08:25:39.444
e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	e27e4c31-792e-46b4-81bf-e2bdbddf5f2b	2026-11-28 08:25:39.445
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	05ca13dc-1356-45c7-b80c-0e57fad1273f	2026-11-28 08:26:59.081
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	8846a71a-15a4-4a50-bef7-a524de434ff4	2026-11-28 08:26:59.082
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	4efcf5dc-5ffd-47ee-8cea-49cf2349ce4c	2026-11-28 08:26:59.084
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	f9353a97-975a-434f-b3dd-9a90b7655aa4	2026-11-28 08:26:59.086
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	03423848-dd5e-4a2c-b7ca-15926452deff	2026-11-28 08:26:59.091
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	8117c76f-6b8f-4eb1-9f76-f6f31125f78a	207076db-7889-4176-966a-6bb3ea0a1b34	2026-11-28 08:26:59.093
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	05ca13dc-1356-45c7-b80c-0e57fad1273f	2026-11-28 08:26:59.095
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	8846a71a-15a4-4a50-bef7-a524de434ff4	2026-11-28 08:26:59.098
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	4efcf5dc-5ffd-47ee-8cea-49cf2349ce4c	2026-11-28 08:26:59.099
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	f9353a97-975a-434f-b3dd-9a90b7655aa4	2026-11-28 08:26:59.1
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	03423848-dd5e-4a2c-b7ca-15926452deff	2026-11-28 08:26:59.101
2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	207076db-7889-4176-966a-6bb3ea0a1b34	2026-11-28 08:26:59.102
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	882a2931-aa29-410d-87b3-fb368bc616b1	2026-11-30 02:56:27.22
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	038a1171-a6ee-4d63-a51c-b5bd0c6d3f71	2026-11-30 02:56:27.222
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	d00c75ac-0b9a-4a83-a7f7-8afcf1532471	2026-11-30 02:56:27.223
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	24dbbaf6-a71a-4c0d-bb68-dc020f238554	2026-11-30 02:56:27.225
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	dbefb196-8fcd-4b2b-8f9c-79da1496e93a	2026-11-30 02:56:27.227
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	0cba1de1-055e-41c0-9d41-b8dd3042e9df	842270f2-ec54-40d7-be9b-52ad8bb434b6	2026-11-30 02:56:27.228
33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	882a2931-aa29-410d-87b3-fb368bc616b1	2026-11-30 02:56:27.23
f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	00fb3b00-06bd-4b65-98a1-9fbe9d2b5416	2026-11-30 03:52:54.11
f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	671734f2-8316-46dc-b109-9f3a46b65da6	2026-11-30 03:52:54.112
f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	9d87f5cb-5212-4787-9094-7d21fdbd90e6	2026-11-30 03:52:54.113
f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	8f304321-ae37-401a-87be-f574c39a1226	2026-11-30 03:52:54.114
f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	736890fe-ec23-4880-9519-d713bd3f2703	2026-11-30 03:52:54.116
f244639d-8b8f-4f48-a548-611bb0acd4bf	221ce709-e6ab-4bee-8ce7-4c47680166d6	d552c868-e5a7-43a3-b5f2-a1f8a89ba024	2026-11-30 03:52:54.117
f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	00fb3b00-06bd-4b65-98a1-9fbe9d2b5416	2026-11-30 03:52:54.119
f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	671734f2-8316-46dc-b109-9f3a46b65da6	2026-11-30 03:52:54.12
f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	9d87f5cb-5212-4787-9094-7d21fdbd90e6	2026-11-30 03:52:54.121
f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	8f304321-ae37-401a-87be-f574c39a1226	2026-11-30 03:52:54.122
f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	736890fe-ec23-4880-9519-d713bd3f2703	2026-11-30 03:52:54.124
f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	d552c868-e5a7-43a3-b5f2-a1f8a89ba024	2026-11-30 03:52:54.125
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	9b2e4a11-2a38-4a21-b754-5ad2ac9ae025	2026-11-30 03:53:18.797
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	e4f6bde1-3296-4043-bdb9-81b5d3bbeda7	2026-11-30 03:53:18.799
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	de1cad64-3894-4930-80bd-7fb7650aba02	2026-11-30 03:53:18.801
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	a5418f32-5c96-4a61-8d4b-ecf5d2a8364c	2026-11-30 03:53:18.802
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	8d09dd54-42e1-4708-8b0a-5c4d28774950	2026-11-30 03:53:18.804
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	ca3abc0b-69ef-4e7e-be8b-b9a142840960	3e7e0c16-521b-4865-b9ca-b3b9f3ed22e9	2026-11-30 03:53:18.805
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	9b2e4a11-2a38-4a21-b754-5ad2ac9ae025	2026-11-30 03:53:18.807
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	e4f6bde1-3296-4043-bdb9-81b5d3bbeda7	2026-11-30 03:53:18.809
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	de1cad64-3894-4930-80bd-7fb7650aba02	2026-11-30 03:53:18.81
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	a5418f32-5c96-4a61-8d4b-ecf5d2a8364c	2026-11-30 03:53:18.811
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	8d09dd54-42e1-4708-8b0a-5c4d28774950	2026-11-30 03:53:18.813
0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	3e7e0c16-521b-4865-b9ca-b3b9f3ed22e9	2026-11-30 03:53:18.814
\.


--
-- Data for Name: emergency_contact; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.emergency_contact (id, "patientId", "clinicId", name, relationship, phone, "createdAt", "updatedAt") FROM stdin;
67a1298a-4991-42cf-ad56-3f28d0f0cc14	eb029376-3d1c-4fc8-ac2e-5148149da615	f244639d-8b8f-4f48-a548-611bb0acd4bf	Jose Reyes (demo)	Spouse	+63 900 000 0000	2026-11-30 03:52:54.184	2026-11-30 03:52:54.184
seed-core-contact-andrea	seed-core-patient-andrea	seed-core-clinic	Jose Reyes (demo)	Spouse	+63 900 000 0000	2026-11-28 04:27:07.263	2026-11-28 04:27:07.263
seed-core-contact-jamie	seed-core-patient-jamie	seed-core-clinic	Taylor Demo	Spouse	+63 900 000 0000	2026-11-28 04:27:07.282	2026-11-28 04:27:07.282
a7c8d253-2dcd-4514-b965-bc9c02286bfb	9c81aa17-a5ce-4bdd-b121-e656c85e8169	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	Jose Reyes (demo)	Spouse	+63 900 000 0000	2026-11-30 03:53:18.898	2026-11-30 03:53:18.898
0aa80245-1505-41df-bc9a-d46700453893	0b548232-4ad6-4640-88be-2f87dc4ebc26	977d92e1-3eb3-4f76-852c-f188c3948894	Jose Reyes (demo)	Spouse	+63 900 000 0000	2026-11-30 03:58:33.796	2026-11-30 03:58:33.796
c3565f16-3774-4078-a9ba-052f540db652	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	83c255dd-b031-4b74-b159-8875d140728c	Jose Reyes (demo)	Spouse	+63 900 000 0000	2026-11-30 06:17:56.408	2026-11-30 06:17:56.408
6aa65cb3-f05d-430e-b53e-d0678a078c0d	7a8508b9-e061-466c-97bd-05a17952a24e	e96c3675-a06f-421d-a863-2157ccfe4bdb	Jose Reyes (demo)	Spouse	+63 900 000 0000	2026-11-28 08:25:39.48	2026-11-28 08:25:39.48
2a2f3f62-bfee-47e9-86a3-c2261b27d16e	251d9214-735e-47f6-8e9c-04f104971cd1	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	Jose Reyes (demo)	Spouse	+63 900 000 0000	2026-11-28 08:26:59.186	2026-11-28 08:26:59.186
faf51918-77bb-4328-90f0-dc15d15a0f42	b7bab58b-9490-4962-a891-1981a7bb7464	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	Jose Reyes (demo)	Spouse	+63 900 000 0000	2026-11-30 02:56:27.302	2026-11-30 02:56:27.302
\.


--
-- Data for Name: health_profile; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.health_profile (id, "patientId", "clinicId", "underDoctorCare", "hadSurgery", "surgeryDetails", "takesMedication", "medicationDetails", allergies, conditions, "smokesOrVapes", "alcoholFrequency", "pregnantOrNursing", "lastDentalVisit", "bleedingGums", "dentalAnxiety", "skippedQuestions", "submittedAt", version, "createdAt", "updatedAt") FROM stdin;
9eb753c0-0ece-49f3-8483-b42cfc3a867b	eb029376-3d1c-4fc8-ac2e-5148149da615	f244639d-8b8f-4f48-a548-611bb0acd4bf	f	t	Appendectomy, June 2023. No complications. (Synthetic demo data)	t	Losartan 50 mg, once daily (Synthetic demo data)	{PENICILLIN}	{HIGH_BLOOD_PRESSURE}	f	OCCASIONALLY	\N	\N	\N	\N	{PREGNANCY,LAST_VISIT,BLEEDING_GUMS,DENTAL_ANXIETY}	2026-11-29 01:00:00+07	1	2026-11-30 03:52:54.179	2026-11-30 03:52:54.179
seed-core-health-andrea	seed-core-patient-andrea	seed-core-clinic	f	t	Appendectomy, June 2023. No complications. (Synthetic demo data)	t	Losartan 50 mg, once daily (Synthetic demo data)	{PENICILLIN}	{HIGH_BLOOD_PRESSURE}	f	OCCASIONALLY	\N	\N	\N	\N	{PREGNANCY,LAST_VISIT,BLEEDING_GUMS,DENTAL_ANXIETY}	2026-11-27 01:00:00+07	1	2026-11-28 04:27:07.24	2026-11-28 04:27:07.24
seed-core-health-alex	seed-core-patient-alex	seed-core-clinic	\N	\N	\N	\N	\N	{}	{}	\N	\N	\N	\N	\N	\N	{}	\N	1	2026-11-28 04:27:07.267	2026-11-28 04:27:07.267
seed-core-health-jamie	seed-core-patient-jamie	seed-core-clinic	f	f	\N	f	\N	{NONE}	{NONE}	f	NEVER	f	WITHIN_6_MONTHS	f	f	{}	2026-11-27 01:00:00+07	1	2026-11-28 04:27:07.276	2026-11-28 04:27:07.276
20253f2e-b47f-430c-87db-b81b62192608	9c81aa17-a5ce-4bdd-b121-e656c85e8169	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	f	t	Appendectomy, June 2023. No complications. (Synthetic demo data)	t	Losartan 50 mg, once daily (Synthetic demo data)	{PENICILLIN}	{HIGH_BLOOD_PRESSURE}	f	OCCASIONALLY	\N	\N	\N	\N	{PREGNANCY,LAST_VISIT,BLEEDING_GUMS,DENTAL_ANXIETY}	2026-11-29 01:00:00+07	1	2026-11-30 03:53:18.889	2026-11-30 03:53:18.889
2c028d2e-3110-45a3-a4c7-8da885d1dc6f	0b548232-4ad6-4640-88be-2f87dc4ebc26	977d92e1-3eb3-4f76-852c-f188c3948894	f	t	Appendectomy, June 2023. No complications. (Synthetic demo data)	t	Losartan 50 mg, once daily (Synthetic demo data)	{PENICILLIN}	{HIGH_BLOOD_PRESSURE}	f	OCCASIONALLY	\N	\N	\N	\N	{PREGNANCY,LAST_VISIT,BLEEDING_GUMS,DENTAL_ANXIETY}	2026-11-29 01:00:00+07	1	2026-11-30 03:58:33.791	2026-11-30 03:58:33.791
e1631080-502b-4f3c-a567-f24413884aee	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	83c255dd-b031-4b74-b159-8875d140728c	f	t	Appendectomy, June 2023. No complications. (Synthetic demo data)	t	Losartan 50 mg, once daily (Synthetic demo data)	{PENICILLIN}	{HIGH_BLOOD_PRESSURE}	f	OCCASIONALLY	\N	\N	\N	\N	{PREGNANCY,LAST_VISIT,BLEEDING_GUMS,DENTAL_ANXIETY}	2026-11-29 01:00:00+07	1	2026-11-30 06:17:56.401	2026-11-30 06:17:56.401
ea87871c-e30c-45b2-80c0-7161cd150f3c	7a8508b9-e061-466c-97bd-05a17952a24e	e96c3675-a06f-421d-a863-2157ccfe4bdb	f	t	Appendectomy, June 2023. No complications. (Synthetic demo data)	t	Losartan 50 mg, once daily (Synthetic demo data)	{PENICILLIN}	{HIGH_BLOOD_PRESSURE}	f	OCCASIONALLY	\N	\N	\N	\N	{PREGNANCY,LAST_VISIT,BLEEDING_GUMS,DENTAL_ANXIETY}	2026-11-27 01:00:00+07	1	2026-11-28 08:25:39.476	2026-11-28 08:25:39.476
781d93ad-aca7-4197-9cb6-7877d0da858d	251d9214-735e-47f6-8e9c-04f104971cd1	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	f	t	Appendectomy, June 2023. No complications. (Synthetic demo data)	t	Losartan 50 mg, once daily (Synthetic demo data)	{PENICILLIN}	{HIGH_BLOOD_PRESSURE}	f	OCCASIONALLY	\N	\N	\N	\N	{PREGNANCY,LAST_VISIT,BLEEDING_GUMS,DENTAL_ANXIETY}	2026-11-27 01:00:00+07	1	2026-11-28 08:26:59.179	2026-11-28 08:26:59.179
38bf82e9-aab9-48dd-8654-1ba9510126b5	b7bab58b-9490-4962-a891-1981a7bb7464	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	f	t	Appendectomy, June 2023. No complications. (Synthetic demo data)	t	Losartan 50 mg, once daily (Synthetic demo data)	{PENICILLIN}	{HIGH_BLOOD_PRESSURE}	f	OCCASIONALLY	\N	\N	\N	\N	{PREGNANCY,LAST_VISIT,BLEEDING_GUMS,DENTAL_ANXIETY}	2026-11-29 01:00:00+07	1	2026-11-30 02:56:27.297	2026-11-30 02:56:27.297
\.


--
-- Data for Name: health_profile_change; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.health_profile_change (id, "patientId", "clinicId", "actorUserId", version, "requestKey", "requestHash", "changedFields", "createdAt") FROM stdin;
\.


--
-- Data for Name: medical_file; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.medical_file (id, "clinicId", "patientId", "visitId", label, category, "mimeType", "storageKey", "byteSize", checksum, "isSynthetic", source, "recordedAt") FROM stdin;
seed-core-file-before	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-filling	Synthetic before example — metadata only	BEFORE	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-01 07:00:00+07
seed-core-file-after	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-filling	Synthetic after example — metadata only	AFTER	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-01 07:00:00+07
seed-core-file-bitewing-left	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-cleaning	Synthetic bitewing-left example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-14 03:45:00+07
seed-core-file-bitewing-right	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-cleaning	Synthetic bitewing-right example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-14 03:45:00+07
ebd21a49-a367-45dd-bfb0-b0c7a168ef3c	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	Synthetic before example — metadata only	BEFORE	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
9ac79545-484b-44e1-b4d9-44ad9811ae84	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	Synthetic after example — metadata only	AFTER	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
4cfb7e68-afa3-4c55-b7e5-4240338b6b84	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	53e6bab3-805d-4236-8f97-82be544df662	Synthetic bitewing-left example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
37a1d16f-d816-47e2-883b-59456966c97f	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	53e6bab3-805d-4236-8f97-82be544df662	Synthetic bitewing-right example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
0f7e3f14-21c0-46ce-92a5-ef77b359a816	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14ade72b-9fce-499d-b0c3-46e2717b9b11	Synthetic before example — metadata only	BEFORE	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
2e2d0467-6cbf-4799-849d-2d6e859ea3b6	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14ade72b-9fce-499d-b0c3-46e2717b9b11	Synthetic after example — metadata only	AFTER	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
607e4364-d93a-4901-ae4b-1c4433ba9909	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	Synthetic bitewing-left example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
83c99c15-05d3-4286-bade-7265501a1549	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	Synthetic bitewing-right example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
aa4313e3-7ef5-4c1e-9000-a3adfd45a4cc	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	fb212a27-f671-4188-bd00-8188fb8c06bb	Synthetic before example — metadata only	BEFORE	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
82584ebf-674b-452d-bcd8-d9abde56d6ed	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	fb212a27-f671-4188-bd00-8188fb8c06bb	Synthetic after example — metadata only	AFTER	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
636b28b7-a41f-4d7f-8a2d-070ca2957b5a	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	6dde6ea7-cc74-4a1e-a66f-6f259488d018	Synthetic bitewing-left example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
8d7f589f-83fd-418d-9e55-9d47c204af2c	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	6dde6ea7-cc74-4a1e-a66f-6f259488d018	Synthetic bitewing-right example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
a993624f-927b-4767-a11d-eb52cd656b60	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	c9d89cc5-1302-44b4-b51a-9e8779be3779	Synthetic before example — metadata only	BEFORE	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
9298ec32-71a3-4a55-9bc9-745580d32e36	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	c9d89cc5-1302-44b4-b51a-9e8779be3779	Synthetic after example — metadata only	AFTER	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-07-03 07:00:00+07
971cc00f-3042-42c5-9339-6a8306911659	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	63ba4211-f2d4-47cf-af6d-78c8a28181c3	Synthetic bitewing-left example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
ca0ba73d-77fe-4015-a2a5-7eaf1558e24d	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	63ba4211-f2d4-47cf-af6d-78c8a28181c3	Synthetic bitewing-right example — metadata only	XRAY	image/jpeg	\N	\N	\N	t	synthetic-clinical-seed:v1	2026-10-16 03:45:00+07
\.


--
-- Data for Name: onboarding_draft; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.onboarding_draft (id, "userId", "clinicId", stage, "schemaVersion", version, "accountData", "agreementData", "healthData", "createdAt", "updatedAt") FROM stdin;
seed-core-draft-alex	seed-core-user-alex	seed-core-clinic	AGREEMENT	1	1	{"email": "alex.demo@example.invalid", "mobile": "+63 900 000 0001", "lastName": "Demo", "firstName": "Alex"}	{"agreement": false, "reminders": false, "signature": "Alex Demo", "examination": false, "agreementVersionId": "seed-core-agreement-v1"}	{"allergies": [], "conditions": [], "hadSurgery": null, "bleedingGums": null, "dentalAnxiety": null, "smokesOrVapes": null, "surgeryDetails": null, "lastDentalVisit": null, "takesMedication": null, "underDoctorCare": null, "alcoholFrequency": null, "skippedQuestions": [], "medicationDetails": null, "pregnantOrNursing": null}	2026-11-28 04:27:07.272	2026-11-28 04:27:07.272
\.


--
-- Data for Name: patient; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.patient (id, "userId", "clinicId", "patientNumber", "firstName", "lastName", "dateOfBirth", mobile, "onboardingStatus", "isActive", "createdAt", "updatedAt") FROM stdin;
seed-core-patient-andrea	seed-core-user-andrea	seed-core-clinic	DEMO-ANDREA	Andrea	Reyes	1994-03-14	+63 917 555 0142	COMPLETED	t	2026-05-12 01:00:00	2026-11-28 04:27:06.941
seed-core-patient-alex	seed-core-user-alex	seed-core-clinic	DEMO-ALEX	Alex	Demo	1990-01-01	+63 900 000 0001	ACCOUNT_CREATED	t	2026-11-21 01:00:00	2026-11-28 04:27:07.022
seed-core-patient-jamie	seed-core-user-jamie	seed-core-clinic	DEMO-JAMIE	Jamie	Demo	1990-01-01	+63 900 000 0002	COMPLETED	t	2026-11-21 01:00:00	2026-11-28 04:27:07.1
7a8508b9-e061-466c-97bd-05a17952a24e	e4a98465-93ad-4b72-846c-03ab2b71f7a2	e96c3675-a06f-421d-a863-2157ccfe4bdb	DEMO-PATIENT	Andrea	Reyes	1994-03-14	+63 917 555 0142	COMPLETED	t	2026-11-28 08:25:39.413	2026-11-28 08:25:39.413
251d9214-735e-47f6-8e9c-04f104971cd1	8b3a046b-2f68-4016-9711-c634ad3899a9	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	DEMO-PATIENT	Andrea	Reyes	1994-03-14	+63 917 555 0142	COMPLETED	t	2026-11-28 08:26:59.021	2026-11-28 08:26:59.021
eb029376-3d1c-4fc8-ac2e-5148149da615	26cb1233-09b8-4d5c-bf64-43dbdb718cec	f244639d-8b8f-4f48-a548-611bb0acd4bf	DEMO-PATIENT	Andrea	Reyes	1994-03-14	+63 917 555 0142	COMPLETED	t	2026-11-30 03:52:54.085	2026-11-30 03:52:54.085
9c81aa17-a5ce-4bdd-b121-e656c85e8169	9ba8192e-6e26-4f02-854e-595055bfad59	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	DEMO-PATIENT	Andrea	Reyes	1994-03-14	+63 917 555 0142	COMPLETED	t	2026-11-30 03:53:18.765	2026-11-30 03:53:18.765
0b548232-4ad6-4640-88be-2f87dc4ebc26	6b1af412-b7e7-43f0-aa80-423fe213a16c	977d92e1-3eb3-4f76-852c-f188c3948894	DEMO-PATIENT	Andrea	Reyes	1994-03-14	+63 917 555 0142	COMPLETED	t	2026-11-30 03:58:33.679	2026-11-30 03:58:33.679
0c4d846b-51d4-4096-a7ba-541e2ab7cd36	8f94cb85-5b54-4b5a-affc-d07300fef7c3	83c255dd-b031-4b74-b159-8875d140728c	DEMO-PATIENT	Andrea	Reyes	1994-03-14	+63 917 555 0142	COMPLETED	t	2026-11-30 06:17:56.023	2026-11-30 06:17:56.023
b7bab58b-9490-4962-a891-1981a7bb7464	c86c251f-b6fc-4e74-ad4d-70f7660376ed	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	DEMO-PATIENT	Andrea	Reyes	1994-03-14	+63 917 555 0142	COMPLETED	t	2026-11-30 02:56:27.197	2026-11-30 02:56:27.197
\.


--
-- Data for Name: prescription; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.prescription (id, "clinicId", "patientId", "visitId", label, instructions, "issuedAt", "isSynthetic", source) FROM stdin;
seed-core-prescription-example	seed-core-clinic	seed-core-patient-andrea	seed-core-visit-filling	Synthetic prescription layout example — not valid for dispensing	Demonstration only. No medication is prescribed by this sample.	2026-07-01 07:00:00+07	t	synthetic-clinical-seed:v1
31b52efe-c5fe-47e2-8096-513f350e61ae	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	Synthetic prescription layout example — not valid for dispensing	Demonstration only. No medication is prescribed by this sample.	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
ee6d0e1b-88c5-4718-a90f-a3131b907498	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14ade72b-9fce-499d-b0c3-46e2717b9b11	Synthetic prescription layout example — not valid for dispensing	Demonstration only. No medication is prescribed by this sample.	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
0ec917ff-3679-47a2-9a93-fbc052833077	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	fb212a27-f671-4188-bd00-8188fb8c06bb	Synthetic prescription layout example — not valid for dispensing	Demonstration only. No medication is prescribed by this sample.	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
8806d919-dae1-430d-8cf2-517cddb54607	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	c9d89cc5-1302-44b4-b51a-9e8779be3779	Synthetic prescription layout example — not valid for dispensing	Demonstration only. No medication is prescribed by this sample.	2026-07-03 07:00:00+07	t	synthetic-clinical-seed:v1
\.


--
-- Data for Name: schedule_exception; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.schedule_exception (id, "clinicId", "dentistId", type, "startsAt", "endsAt", reason, "createdAt", "updatedAt") FROM stdin;
2bcdffbc-dda1-4492-9b74-7202904e89a1	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	\N	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 10:00:00+07	Synthetic demo clinic closure	2026-11-30 02:56:27.277	2026-11-30 02:56:27.277
seed-core-exception-clinic	seed-core-clinic	\N	BLOCKED	2026-12-03 01:00:00+07	2026-12-03 10:00:00+07	Synthetic demo clinic closure	2026-11-28 04:27:07.225	2026-11-28 04:27:07.225
seed-core-exception-dentist	seed-core-clinic	seed-core-dentist-paolo-lim	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 04:00:00+07	Synthetic demo dentist leave	2026-11-28 04:27:07.228	2026-11-28 04:27:07.228
72e695e9-d6ab-4400-ad25-35de5b165a85	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	4c5fc761-9518-4af0-b933-426e17f56073	BLOCKED	2026-12-07 01:00:00+07	2026-12-07 04:00:00+07	Synthetic demo dentist leave	2026-11-30 02:56:27.279	2026-11-30 02:56:27.279
ac58eaa7-2b09-4d5d-a9e3-18657b34cb64	f244639d-8b8f-4f48-a548-611bb0acd4bf	\N	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 10:00:00+07	Synthetic demo clinic closure	2026-11-30 03:52:54.163	2026-11-30 03:52:54.163
c0465507-96d0-4c1a-8e95-a82df1d3ec3e	f244639d-8b8f-4f48-a548-611bb0acd4bf	5bdc4bcd-d242-4e45-9312-a2b1d9939ba6	BLOCKED	2026-12-07 01:00:00+07	2026-12-07 04:00:00+07	Synthetic demo dentist leave	2026-11-30 03:52:54.166	2026-11-30 03:52:54.166
fa8849a4-13d2-4369-a312-1d22d90664a9	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	\N	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 10:00:00+07	Synthetic demo clinic closure	2026-11-30 03:53:18.862	2026-11-30 03:53:18.862
2ea29ada-e1ab-4ea8-af6c-d1433bea9854	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	7c42bb44-5bf7-4e42-b648-6b4ff1e9a63c	BLOCKED	2026-12-07 01:00:00+07	2026-12-07 04:00:00+07	Synthetic demo dentist leave	2026-11-30 03:53:18.865	2026-11-30 03:53:18.865
8a99d2e7-b020-45ba-8b02-2dfeeff20215	977d92e1-3eb3-4f76-852c-f188c3948894	\N	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 10:00:00+07	Synthetic demo clinic closure	2026-11-30 03:58:33.774	2026-11-30 03:58:33.774
72abbaae-6d1a-4b42-af77-197b8baab87f	977d92e1-3eb3-4f76-852c-f188c3948894	0fca1bcb-3091-49d8-a111-a3b18fbeba2f	BLOCKED	2026-12-07 01:00:00+07	2026-12-07 04:00:00+07	Synthetic demo dentist leave	2026-11-30 03:58:33.777	2026-11-30 03:58:33.777
3bb9fab2-261a-4763-9c3f-93b7bbb7b232	83c255dd-b031-4b74-b159-8875d140728c	\N	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 10:00:00+07	Synthetic demo clinic closure	2026-11-30 06:17:56.27	2026-11-30 06:17:56.27
seed-registration-exception-clinic	seed-registration-clinic	\N	BLOCKED	2026-12-03 01:00:00+07	2026-12-03 10:00:00+07	Synthetic demo clinic closure	2026-11-28 08:18:24.753	2026-11-28 08:18:24.753
seed-registration-exception-dentist	seed-registration-clinic	seed-registration-dentist-paolo-lim	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 04:00:00+07	Synthetic demo dentist leave	2026-11-28 08:18:24.755	2026-11-28 08:18:24.755
c36241bf-e5f3-452e-bd96-42ddc4d39e52	83c255dd-b031-4b74-b159-8875d140728c	4c740658-92ac-4ea9-add3-367fbf51e56d	BLOCKED	2026-12-07 01:00:00+07	2026-12-07 04:00:00+07	Synthetic demo dentist leave	2026-11-30 06:17:56.296	2026-11-30 06:17:56.296
1352cb7d-1ccc-4371-913a-cf7e785a3910	e96c3675-a06f-421d-a863-2157ccfe4bdb	\N	BLOCKED	2026-12-03 01:00:00+07	2026-12-03 10:00:00+07	Synthetic demo clinic closure	2026-11-28 08:25:39.466	2026-11-28 08:25:39.466
4ab5743f-440c-4cb0-8fa1-60b0665756bb	e96c3675-a06f-421d-a863-2157ccfe4bdb	ce0eda0c-44d3-4db3-b32f-91153205b7a4	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 04:00:00+07	Synthetic demo dentist leave	2026-11-28 08:25:39.468	2026-11-28 08:25:39.468
351ad800-222f-440f-a9ef-33616cbcf611	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	\N	BLOCKED	2026-12-03 01:00:00+07	2026-12-03 10:00:00+07	Synthetic demo clinic closure	2026-11-28 08:26:59.161	2026-11-28 08:26:59.161
15174049-ab56-4fb7-b0a2-fd542c953b76	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	62925397-782e-449d-83a4-97abc5d3dbfd	BLOCKED	2026-12-05 01:00:00+07	2026-12-05 04:00:00+07	Synthetic demo dentist leave	2026-11-28 08:26:59.163	2026-11-28 08:26:59.163
\.


--
-- Data for Name: service; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.service (id, "clinicId", slug, name, description, "iconKey", "durationMinutes", "bufferBeforeMinutes", "bufferAfterMinutes", "priceType", "priceMinor", currency, "isActive", "createdAt", "updatedAt") FROM stdin;
seed-core-service-checkup	seed-core-clinic	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-28 04:27:07.115	2026-11-28 04:27:07.115
seed-core-service-cleaning	seed-core-clinic	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-28 04:27:07.126	2026-11-28 04:27:07.126
seed-core-service-filling	seed-core-clinic	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-28 04:27:07.13	2026-11-28 04:27:07.13
seed-core-service-whitening	seed-core-clinic	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-28 04:27:07.134	2026-11-28 04:27:07.134
seed-core-service-braces	seed-core-clinic	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-28 04:27:07.14	2026-11-28 04:27:07.14
seed-core-service-pain	seed-core-clinic	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-28 04:27:07.146	2026-11-28 04:27:07.146
seed-registration-service-checkup	seed-registration-clinic	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-28 08:18:24.67	2026-11-28 08:18:24.67
seed-registration-service-cleaning	seed-registration-clinic	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-28 08:18:24.675	2026-11-28 08:18:24.675
seed-registration-service-filling	seed-registration-clinic	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-28 08:18:24.681	2026-11-28 08:18:24.681
seed-registration-service-whitening	seed-registration-clinic	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-28 08:18:24.685	2026-11-28 08:18:24.685
seed-registration-service-braces	seed-registration-clinic	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-28 08:18:24.688	2026-11-28 08:18:24.688
seed-registration-service-pain	seed-registration-clinic	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-28 08:18:24.691	2026-11-28 08:18:24.691
9b2e4a11-2a38-4a21-b754-5ad2ac9ae025	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-30 03:53:18.78	2026-11-30 03:53:18.78
e4f6bde1-3296-4043-bdb9-81b5d3bbeda7	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-30 03:53:18.784	2026-11-30 03:53:18.784
de1cad64-3894-4930-80bd-7fb7650aba02	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-30 03:53:18.786	2026-11-30 03:53:18.786
a5418f32-5c96-4a61-8d4b-ecf5d2a8364c	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-30 03:53:18.788	2026-11-30 03:53:18.788
8d09dd54-42e1-4708-8b0a-5c4d28774950	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-30 03:53:18.79	2026-11-30 03:53:18.79
3e7e0c16-521b-4865-b9ca-b3b9f3ed22e9	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-30 03:53:18.793	2026-11-30 03:53:18.793
4400bd08-8fa2-4013-bc4f-20274f98daf0	e96c3675-a06f-421d-a863-2157ccfe4bdb	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-28 08:25:39.418	2026-11-28 08:25:39.418
0c41084f-2e5c-4f4f-92b3-6884329648bc	e96c3675-a06f-421d-a863-2157ccfe4bdb	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-28 08:25:39.419	2026-11-28 08:25:39.419
c9ab6ccb-67b0-4447-a628-c04f1c02adb6	e96c3675-a06f-421d-a863-2157ccfe4bdb	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-28 08:25:39.42	2026-11-28 08:25:39.42
03e00237-c6f6-4ba8-bf14-e950b218f6db	e96c3675-a06f-421d-a863-2157ccfe4bdb	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-28 08:25:39.421	2026-11-28 08:25:39.421
096db0e3-0182-4c6d-8446-352f1bd127be	e96c3675-a06f-421d-a863-2157ccfe4bdb	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-28 08:25:39.423	2026-11-28 08:25:39.423
e27e4c31-792e-46b4-81bf-e2bdbddf5f2b	e96c3675-a06f-421d-a863-2157ccfe4bdb	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-28 08:25:39.425	2026-11-28 08:25:39.425
05ca13dc-1356-45c7-b80c-0e57fad1273f	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-28 08:26:59.053	2026-11-28 08:26:59.053
8846a71a-15a4-4a50-bef7-a524de434ff4	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-28 08:26:59.059	2026-11-28 08:26:59.059
4efcf5dc-5ffd-47ee-8cea-49cf2349ce4c	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-28 08:26:59.063	2026-11-28 08:26:59.063
f9353a97-975a-434f-b3dd-9a90b7655aa4	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-28 08:26:59.068	2026-11-28 08:26:59.068
03423848-dd5e-4a2c-b7ca-15926452deff	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-28 08:26:59.073	2026-11-28 08:26:59.073
207076db-7889-4176-966a-6bb3ea0a1b34	2fabc4ac-354e-40ca-a7a2-529d53e2e2e2	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-28 08:26:59.075	2026-11-28 08:26:59.075
1545aad5-9437-4cb4-bb5f-5e700cd69abc	977d92e1-3eb3-4f76-852c-f188c3948894	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-30 03:58:33.688	2026-11-30 03:58:33.688
394bfb3e-d475-47b8-9e57-976e44f71d53	977d92e1-3eb3-4f76-852c-f188c3948894	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-30 03:58:33.69	2026-11-30 03:58:33.69
5c032645-ce7a-408a-a629-4cac8223bb89	977d92e1-3eb3-4f76-852c-f188c3948894	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-30 03:58:33.692	2026-11-30 03:58:33.692
8c82c766-6833-4668-921a-b9297d95629f	977d92e1-3eb3-4f76-852c-f188c3948894	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-30 03:58:33.694	2026-11-30 03:58:33.694
b60cc893-209c-42b0-9109-a3ae8e2fdcb2	977d92e1-3eb3-4f76-852c-f188c3948894	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-30 03:58:33.695	2026-11-30 03:58:33.695
fdd80746-cad3-4fd1-babb-db403fe30c7a	977d92e1-3eb3-4f76-852c-f188c3948894	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-30 03:58:33.696	2026-11-30 03:58:33.696
882a2931-aa29-410d-87b3-fb368bc616b1	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-30 02:56:27.205	2026-11-30 02:56:27.205
038a1171-a6ee-4d63-a51c-b5bd0c6d3f71	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-30 02:56:27.21	2026-11-30 02:56:27.21
d00c75ac-0b9a-4a83-a7f7-8afcf1532471	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-30 02:56:27.212	2026-11-30 02:56:27.212
24dbbaf6-a71a-4c0d-bb68-dc020f238554	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-30 02:56:27.213	2026-11-30 02:56:27.213
dbefb196-8fcd-4b2b-8f9c-79da1496e93a	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-30 02:56:27.215	2026-11-30 02:56:27.215
842270f2-ec54-40d7-be9b-52ad8bb434b6	33bdf0f9-ca8b-4e95-a0af-c1aabc589e03	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-30 02:56:27.217	2026-11-30 02:56:27.217
00fb3b00-06bd-4b65-98a1-9fbe9d2b5416	f244639d-8b8f-4f48-a548-611bb0acd4bf	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-30 03:52:54.098	2026-11-30 03:52:54.098
671734f2-8316-46dc-b109-9f3a46b65da6	f244639d-8b8f-4f48-a548-611bb0acd4bf	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-30 03:52:54.101	2026-11-30 03:52:54.101
9d87f5cb-5212-4787-9094-7d21fdbd90e6	f244639d-8b8f-4f48-a548-611bb0acd4bf	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-30 03:52:54.102	2026-11-30 03:52:54.102
8f304321-ae37-401a-87be-f574c39a1226	f244639d-8b8f-4f48-a548-611bb0acd4bf	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-30 03:52:54.104	2026-11-30 03:52:54.104
736890fe-ec23-4880-9519-d713bd3f2703	f244639d-8b8f-4f48-a548-611bb0acd4bf	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-30 03:52:54.105	2026-11-30 03:52:54.105
d552c868-e5a7-43a3-b5f2-a1f8a89ba024	f244639d-8b8f-4f48-a548-611bb0acd4bf	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-30 03:52:54.107	2026-11-30 03:52:54.107
ca3d7df1-6060-4979-a8bb-a026ddb0708c	83c255dd-b031-4b74-b159-8875d140728c	checkup	Check-up & consultation	\N	service-checkup	30	0	0	FIXED	80000	PHP	t	2026-11-30 06:17:56.072	2026-11-30 06:17:56.072
76e2e681-f795-4927-be49-7b3bbeb59375	83c255dd-b031-4b74-b159-8875d140728c	cleaning	Cleaning & polish	\N	service-cleaning	45	0	0	FROM	120000	PHP	t	2026-11-30 06:17:56.077	2026-11-30 06:17:56.077
827bcd93-d3b7-4b0d-b1f2-618da2248f2f	83c255dd-b031-4b74-b159-8875d140728c	filling	Tooth filling	\N	service-filling	60	0	0	FROM	150000	PHP	t	2026-11-30 06:17:56.079	2026-11-30 06:17:56.079
e183abba-e1a7-49ea-b197-493282c5ed6e	83c255dd-b031-4b74-b159-8875d140728c	whitening	Whitening	\N	service-whitening	60	0	0	FIXED	650000	PHP	t	2026-11-30 06:17:56.08	2026-11-30 06:17:56.08
5ac041b6-ef3d-40f0-8e7a-bd37321433ca	83c255dd-b031-4b74-b159-8875d140728c	braces	Braces consultation	\N	service-braces	30	0	0	FREE	0	PHP	t	2026-11-30 06:17:56.082	2026-11-30 06:17:56.082
f76c57ac-65e8-45e0-a4b7-b13d07fc77aa	83c255dd-b031-4b74-b159-8875d140728c	pain	Something hurts	\N	service-pain	30	0	0	QUOTE	\N	PHP	t	2026-11-30 06:17:56.084	2026-11-30 06:17:56.084
\.


--
-- Data for Name: session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.session (id, "expiresAt", token, "createdAt", "updatedAt", "ipAddress", "userAgent", "userId") FROM stdin;
Cn9b3muUfmRpgPCNLF3CAPvtxiMuamb4	2026-12-07 06:17:55.903	7KPBNSR5F7kKzQoP3pHmmeewOHba47qI	2026-11-30 06:17:55.905	2026-11-30 06:17:55.905	0000:0000:0000:0000:0000:0000:0000:0000	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	8f94cb85-5b54-4b5a-affc-d07300fef7c3
\.


--
-- Data for Name: tooth_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tooth_history (id, "clinicId", "patientId", "toothRecordId", "visitId", status, description, "recordedAt") FROM stdin;
seed-core-history-filling-16	seed-core-clinic	seed-core-patient-andrea	seed-core-tooth-16	seed-core-visit-filling	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-01 07:00:00+07
seed-core-history-filling-26	seed-core-clinic	seed-core-patient-andrea	seed-core-tooth-26	seed-core-visit-filling	FILLING	Synthetic composite restoration recorded	2026-07-01 07:00:00+07
seed-core-history-filling-46	seed-core-clinic	seed-core-patient-andrea	seed-core-tooth-46	seed-core-visit-filling	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-01 07:00:00+07
seed-core-history-cleaning-36	seed-core-clinic	seed-core-patient-andrea	seed-core-tooth-36	seed-core-visit-cleaning	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-14 03:45:00+07
seed-core-history-cleaning-37	seed-core-clinic	seed-core-patient-andrea	seed-core-tooth-37	seed-core-visit-cleaning	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-14 03:45:00+07
seed-core-history-cleaning-18	seed-core-clinic	seed-core-patient-andrea	seed-core-tooth-18	seed-core-visit-cleaning	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-14 03:45:00+07
seed-core-history-cleaning-28	seed-core-clinic	seed-core-patient-andrea	seed-core-tooth-28	seed-core-visit-cleaning	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-14 03:45:00+07
6e49d08d-e41a-49ce-b116-c18f7f458d47	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	20c7f979-4046-438c-a5c4-48bbad9f9950	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-03 07:00:00+07
f173e1f1-d84c-41db-8883-ce743c511e66	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	b135b405-0ea5-4a88-b7d5-3a42f7f894b1	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	FILLING	Synthetic composite restoration recorded	2026-07-03 07:00:00+07
d284f85e-8209-4ae5-adef-b93d0a42ba93	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	1e3fe284-503a-4fa7-a34b-d8238ecd95f8	727a3f29-8485-4cbb-aa7b-5f66ea6ad262	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-03 07:00:00+07
3eda8d48-3524-4d10-9f86-d9a48aa25f8c	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	dd8600d8-95ad-4177-b14d-3b89633cf146	53e6bab3-805d-4236-8f97-82be544df662	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
eab6b2a0-c868-4545-84d2-0f8d147a0d7f	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	03c7144f-c014-4f47-afd0-6ae8cd0cac37	53e6bab3-805d-4236-8f97-82be544df662	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
83960dca-3b4e-46b3-9a02-fcb12196ba28	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	0f2ff6a2-8077-44aa-9c5d-21bcb6e898a6	53e6bab3-805d-4236-8f97-82be544df662	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
afec8750-f68b-4f80-b96c-0f57713601fd	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	0113fea2-c329-490d-96a7-ebeac533e02a	53e6bab3-805d-4236-8f97-82be544df662	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
4494d894-0f8a-468f-9c82-16a83bf8c309	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	8b79aeef-0be4-4c39-b897-365163909d94	14ade72b-9fce-499d-b0c3-46e2717b9b11	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-03 07:00:00+07
9d9fb304-3fbf-485c-afe3-23e07facbf0b	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	1af74b60-1fa8-432a-84d7-512398b6d8e8	14ade72b-9fce-499d-b0c3-46e2717b9b11	FILLING	Synthetic composite restoration recorded	2026-07-03 07:00:00+07
664beb9a-3322-4b2c-a5f4-d011de60fb74	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	408d905b-5cbf-4e33-ab4c-8395d0d4318e	14ade72b-9fce-499d-b0c3-46e2717b9b11	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-03 07:00:00+07
06b8c653-739d-439c-9741-a607e4a020ca	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	749f9abb-44d6-4499-b432-990867933a26	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
3d97ffda-37af-4c97-80ae-75648a976fdf	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	460d99e1-4c20-421b-848e-a1a1f8074644	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
9db0d1b1-1887-4ebf-9f59-03b23a3a2e00	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	f5635429-de57-4a16-97ea-63d64284ba88	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
18315406-dc5b-4fea-8f91-3d44e8ba02cb	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	5856e97e-863f-466c-a19d-b7f733ef2865	70c0bc9c-730e-42b6-8d14-04d52ebd8d71	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
7e5764c2-d2ee-4530-a5bb-28c22d7779ba	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	f0874a81-7a91-4a65-ba48-f0ce1a84ff8f	fb212a27-f671-4188-bd00-8188fb8c06bb	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-03 07:00:00+07
11a1b6e1-fcbe-410e-9f54-6a9abb4bd27b	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	b3e0c4f5-5581-45b3-9ef6-c047dc01f288	fb212a27-f671-4188-bd00-8188fb8c06bb	FILLING	Synthetic composite restoration recorded	2026-07-03 07:00:00+07
14236496-4d60-4c8e-9a02-d7ea2217f535	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	9c9a9f79-b2db-459a-a368-26e8808d6e76	fb212a27-f671-4188-bd00-8188fb8c06bb	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-03 07:00:00+07
13759301-673e-435b-a345-609f09ac04ef	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	ad928629-d0cb-4c2a-a42f-7072d7b29a1b	6dde6ea7-cc74-4a1e-a66f-6f259488d018	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
a4646d01-be0f-46a2-9c3f-1c4c719a1b8e	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	8fae3bf2-5e58-4d19-9b57-650f10085805	6dde6ea7-cc74-4a1e-a66f-6f259488d018	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
962599c2-b33d-446a-8eb0-f6a9f62e4215	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	0bb868a3-a7f5-4c69-ae84-fa65b09f044f	6dde6ea7-cc74-4a1e-a66f-6f259488d018	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
555ce60a-c98d-4ae5-988f-b90cba42b997	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	07feabe7-08e6-4fe6-ba26-4c1ae2fde122	6dde6ea7-cc74-4a1e-a66f-6f259488d018	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
b2a9c91e-7a4c-4adb-b96e-357fcd8a524a	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	98c09c80-cd6f-4bef-a6e0-09c30e13ce62	c9d89cc5-1302-44b4-b51a-9e8779be3779	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-03 07:00:00+07
9fb412c5-7ac6-4cfd-aed5-c66764e0d6c4	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	5e5667dc-9165-4514-b580-7c499ebb2e9b	c9d89cc5-1302-44b4-b51a-9e8779be3779	FILLING	Synthetic composite restoration recorded	2026-07-03 07:00:00+07
3512ead1-2c67-4e3f-8c0e-ed6e3285f291	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	2f0b9c7f-39e7-4547-b5fe-b7acc7f0fdbf	c9d89cc5-1302-44b4-b51a-9e8779be3779	FILLING	Synthetic baseline observation; not a claim of treatment during this visit	2026-07-03 07:00:00+07
fa6f0148-c486-4c18-a27f-2604e57cca6a	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	6abebaad-e4ee-411e-8c2a-d9c5525227b2	63ba4211-f2d4-47cf-af6d-78c8a28181c3	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
9b1b8d7c-dd08-457f-a376-2428f054e9d8	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	535f5b6a-aaec-4963-a345-4eaf840736de	63ba4211-f2d4-47cf-af6d-78c8a28181c3	WATCH	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
4b2fc43d-7a1c-4521-abb1-9c3731d89d10	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	b4e97c74-3913-41d4-9909-3ad4fecf85f4	63ba4211-f2d4-47cf-af6d-78c8a28181c3	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
e69a3fe1-e95b-4ab9-8fc8-f290b41bc089	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	8fb4558b-db1f-447d-9c4e-1d8bf1fe5a1f	63ba4211-f2d4-47cf-af6d-78c8a28181c3	MISSING	Synthetic baseline observation; not a claim of treatment during this visit	2026-10-16 03:45:00+07
\.


--
-- Data for Name: tooth_record; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tooth_record (id, "clinicId", "patientId", number, status, note, "updatedAt") FROM stdin;
seed-core-tooth-11	seed-core-clinic	seed-core-patient-andrea	11	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.624
seed-core-tooth-12	seed-core-clinic	seed-core-patient-andrea	12	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.627
seed-core-tooth-13	seed-core-clinic	seed-core-patient-andrea	13	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.629
seed-core-tooth-14	seed-core-clinic	seed-core-patient-andrea	14	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.632
seed-core-tooth-15	seed-core-clinic	seed-core-patient-andrea	15	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.637
seed-core-tooth-16	seed-core-clinic	seed-core-patient-andrea	16	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.64
seed-core-tooth-17	seed-core-clinic	seed-core-patient-andrea	17	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.643
seed-core-tooth-18	seed-core-clinic	seed-core-patient-andrea	18	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.646
seed-core-tooth-21	seed-core-clinic	seed-core-patient-andrea	21	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.648
seed-core-tooth-22	seed-core-clinic	seed-core-patient-andrea	22	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.65
seed-core-tooth-23	seed-core-clinic	seed-core-patient-andrea	23	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.656
seed-core-tooth-24	seed-core-clinic	seed-core-patient-andrea	24	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.658
seed-core-tooth-25	seed-core-clinic	seed-core-patient-andrea	25	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.66
seed-core-tooth-26	seed-core-clinic	seed-core-patient-andrea	26	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.662
seed-core-tooth-27	seed-core-clinic	seed-core-patient-andrea	27	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.664
seed-core-tooth-28	seed-core-clinic	seed-core-patient-andrea	28	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.666
seed-core-tooth-31	seed-core-clinic	seed-core-patient-andrea	31	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.668
seed-core-tooth-32	seed-core-clinic	seed-core-patient-andrea	32	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.675
seed-core-tooth-33	seed-core-clinic	seed-core-patient-andrea	33	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.678
seed-core-tooth-34	seed-core-clinic	seed-core-patient-andrea	34	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.68
seed-core-tooth-35	seed-core-clinic	seed-core-patient-andrea	35	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.682
seed-core-tooth-36	seed-core-clinic	seed-core-patient-andrea	36	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.687
seed-core-tooth-37	seed-core-clinic	seed-core-patient-andrea	37	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.689
seed-core-tooth-38	seed-core-clinic	seed-core-patient-andrea	38	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.691
seed-core-tooth-41	seed-core-clinic	seed-core-patient-andrea	41	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.693
seed-core-tooth-42	seed-core-clinic	seed-core-patient-andrea	42	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.694
seed-core-tooth-43	seed-core-clinic	seed-core-patient-andrea	43	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.696
seed-core-tooth-44	seed-core-clinic	seed-core-patient-andrea	44	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.697
seed-core-tooth-45	seed-core-clinic	seed-core-patient-andrea	45	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.698
seed-core-tooth-46	seed-core-clinic	seed-core-patient-andrea	46	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.7
seed-core-tooth-47	seed-core-clinic	seed-core-patient-andrea	47	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.702
seed-core-tooth-48	seed-core-clinic	seed-core-patient-andrea	48	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:40:42.704
ba651ece-508c-4cab-b57d-acb463da81f1	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	11	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.23
5c866440-410e-4e92-8534-d397f3da0291	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	12	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.232
43acdeaf-7d26-4e4a-b88d-71d7f7f62f48	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	13	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.233
b08c70a8-d8bf-421f-b5e2-cc32ca6bbe56	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	14	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.235
c852b870-9956-4573-9494-8ec92678ec74	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	15	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.236
20c7f979-4046-438c-a5c4-48bbad9f9950	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	16	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.237
d13e6157-fb1b-4326-857b-d194a70dac2f	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	17	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.238
0f2ff6a2-8077-44aa-9c5d-21bcb6e898a6	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	18	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.24
67976fd6-d812-46fc-a0a2-322dfddaf426	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	21	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.241
d5fd5164-bfcf-41e0-b983-ed896c2114b9	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	22	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.243
f17a6472-d501-40ab-916c-2bbafb12ea04	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	23	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.244
aead8c0e-4168-45ab-b4e5-573c022072b2	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	24	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.245
a811ef3f-9744-466b-8045-0b79a56a22eb	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	25	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.246
b135b405-0ea5-4a88-b7d5-3a42f7f894b1	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	26	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.248
fe99166d-24fc-4591-a977-00cbfb6eb91a	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	27	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.249
0113fea2-c329-490d-96a7-ebeac533e02a	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	28	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.25
16468d7b-8530-46be-8452-d6c4d47aebf3	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	31	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.251
8ecb75b2-7825-45ac-ad6f-e1acbc6614c9	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	32	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.252
ea05f715-7bd3-4d5e-ac9a-ecba7c1743d4	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	33	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.253
37349609-5684-442e-a2d4-95528201277a	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	34	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.254
801b85ff-40f1-43df-95f3-9e4a6daaa3e7	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	35	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.255
dd8600d8-95ad-4177-b14d-3b89633cf146	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	36	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.257
03c7144f-c014-4f47-afd0-6ae8cd0cac37	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	37	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.258
735fefc1-66c9-4eb5-8cea-e16f6ce04b6e	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	38	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.261
52606cb3-67cf-48be-80f5-31ac3ff9e68c	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	41	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.263
a7612380-255c-4857-9b4e-48c755ba6748	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	42	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.264
cdad42e6-6f28-4231-bce8-6e09d24faa30	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	43	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.265
6b7d135c-bc3c-4355-a422-9c0609916c49	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	44	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.266
48045974-3ad0-4f00-81c6-4c454bd703b4	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	45	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.267
1e3fe284-503a-4fa7-a34b-d8238ecd95f8	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	46	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.268
63250fab-649e-43fd-8300-2bccfa58fe69	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	47	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.269
ada7dbfd-bea1-4c8d-8e89-9539583c50cb	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	48	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:52:54.27
32aac468-8d0f-4934-93c1-dc774037020d	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	11	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.003
5dfc80c5-c1e6-4335-8316-f030f6f450d0	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	12	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.005
b4042831-d6b8-41f7-bf3e-7c035ccce422	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	13	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.007
a4af45df-6caf-4903-9e32-4269d3d3acea	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	14	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.009
21a30a3d-a7f4-4875-8231-cca8a61b2c52	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	15	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.012
8b79aeef-0be4-4c39-b897-365163909d94	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	16	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.015
3b044b9b-a860-4ea6-8e9e-0bca15d724ae	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	17	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.017
f5635429-de57-4a16-97ea-63d64284ba88	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	18	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.019
c4eb6142-f098-4b22-9a69-26f194ebff51	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	21	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.021
65247b27-0f4e-46e6-a8ea-fb0c9dd297eb	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	22	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.023
47fecad7-21da-4f8e-bbc3-4d7903585436	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	23	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.025
60660623-da92-4478-9093-c2df8816084c	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	24	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.027
9f1b3340-6b16-46cd-a167-eb33d86ec371	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	25	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.028
1af74b60-1fa8-432a-84d7-512398b6d8e8	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	26	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.03
27a77e3d-7d5e-4bd3-a407-0be863b3b0b6	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	27	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.031
5856e97e-863f-466c-a19d-b7f733ef2865	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	28	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.033
81b49058-5eb3-428f-a5e0-6f6a6e5d0bfe	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	31	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.034
93c40d59-654a-4137-a162-315787c63e72	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	32	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.035
e6761937-4b5f-4b22-b95f-0f5cdacc550d	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	33	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.037
7b7cfdc2-5d06-4c79-b803-bd9569857d47	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	34	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.038
6c81ce38-8d86-45c0-adc0-317d6335e5a2	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	35	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.04
749f9abb-44d6-4499-b432-990867933a26	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	36	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.042
460d99e1-4c20-421b-848e-a1a1f8074644	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	37	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.095
edfe0975-6bac-4bac-882d-e473e0d38af0	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	38	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.097
ca5ea674-70de-4ea9-b50a-f1f95c794916	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	41	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.098
e7312ad8-50f7-486a-b2ea-bf288853d420	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	42	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.101
7c99a846-f68b-493a-b098-033196ce0e70	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	43	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.102
d626b633-821e-4db8-a075-9d9859df8e8c	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	44	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.106
c38f5e92-8e52-40a9-8e49-26145d8425b0	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	45	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.109
408d905b-5cbf-4e33-ab4c-8395d0d4318e	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	46	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.11
3208f555-0dab-47f6-b27b-b7a9e2b7ec61	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	47	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.112
d51562ff-5ba6-4bfd-81b8-c5ab945ce004	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	48	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:53:19.113
ced8e8b3-cebf-4076-884e-b88e2cc36ca6	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	11	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.837
758f26e1-0de5-4e9d-9756-45478211c99f	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	12	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.839
939d2c0e-8e9f-4fea-af52-49424ada0832	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	13	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.84
d02fee89-aa1c-4260-b207-97b557290646	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	14	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.842
404687d8-9b9d-4f24-84d2-df6066e716df	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	15	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.843
f0874a81-7a91-4a65-ba48-f0ce1a84ff8f	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	16	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.844
4b4bff4c-6143-493c-91a6-798293b3a8c9	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	17	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.846
0bb868a3-a7f5-4c69-ae84-fa65b09f044f	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	18	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.847
657c2aa0-750d-4170-b97e-3683f0c910fa	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	21	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.848
cf8d4598-69c1-427b-b042-8784a0a44d15	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	22	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.849
51f541f2-11ce-4599-bdb4-8a927195f020	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	23	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.85
dc295bc7-c045-4351-968a-f573985fa0a2	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	24	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.851
0d20ec83-d9a2-48c9-9b91-07e9dfcd7a2a	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	25	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.852
b3e0c4f5-5581-45b3-9ef6-c047dc01f288	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	26	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.853
5208c5b5-ade6-4d1a-bb4c-e660ebeb59d1	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	27	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.854
07feabe7-08e6-4fe6-ba26-4c1ae2fde122	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	28	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.854
e346235d-1f27-4a2b-98aa-2a1c8673995e	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	31	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.856
aed1b840-a09a-4ecf-b12e-699184c0b3b3	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	32	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.857
45ed2b2c-94e9-4b25-bcef-80e38b3779eb	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	33	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.858
69a8c7f6-ea51-4046-a5cd-d4358cfa706c	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	34	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.859
e5addadc-e88f-4b79-9ae0-85066af6e6f2	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	35	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.86
ad928629-d0cb-4c2a-a42f-7072d7b29a1b	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	36	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.861
8fae3bf2-5e58-4d19-9b57-650f10085805	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	37	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.862
061940d7-cbaf-4758-ae74-a0dbc65c4122	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	38	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.863
608ded5b-539d-4424-9a7a-b58e8dcd12cc	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	41	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.864
88d380c0-f313-4019-a765-d702b667dc62	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	42	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.865
43d6abc4-35a0-4baa-b7f1-148347cf35d6	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	43	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.866
e8d37964-31c2-4e51-b3a3-14a4695380fc	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	44	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.866
fa09ca04-09bd-4ee3-981d-a11e80995217	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	45	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.868
9c9a9f79-b2db-459a-a368-26e8808d6e76	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	46	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.868
9a94cc0a-c968-46f3-9b39-eff2c3385fb2	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	47	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.869
2ebca3c6-13fc-4aa5-9bc6-31e0eed6401f	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	48	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 03:58:33.87
a2903f37-97a6-4648-95f1-e21075d9b9ed	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	11	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.518
cb330388-6d81-4e1b-a2d0-d0afe7aa01d0	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	12	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.526
e26cff40-4bde-42d0-9198-4dc8dc38900e	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	13	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.527
22f29801-1fe9-42c2-84fc-79579a2f83e0	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	14	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.528
89c2c70a-2628-484c-afa5-58cdf9f0958d	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	15	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.529
98c09c80-cd6f-4bef-a6e0-09c30e13ce62	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	16	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.531
00071f76-c3d3-4889-9868-5327b8b1d06d	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	17	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.532
b4e97c74-3913-41d4-9909-3ad4fecf85f4	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	18	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.533
215fd746-5c8a-4eb2-b2a9-35c7c33c76e8	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	21	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.534
5a58a968-e939-4df9-8630-a96d826eacac	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	22	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.534
a106142b-8da9-493f-89a7-5a495fd29a1f	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	23	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.535
bbc9038e-b7e0-487b-b162-ba68609c5fa9	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	24	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.536
39771feb-130e-45ca-950d-5f4f8627817a	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	25	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.537
5e5667dc-9165-4514-b580-7c499ebb2e9b	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	26	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.537
9e9cd483-a2c0-447e-9a7e-dd0b43ae6d86	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	27	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.538
8fb4558b-db1f-447d-9c4e-1d8bf1fe5a1f	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	28	MISSING	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.539
826562de-392f-435f-8b9d-b93537363851	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	31	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.54
4d006374-978c-41f2-a9d3-2849f385d03c	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	32	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.54
45a9b544-d16a-4f55-b23e-c0e9090fd2cc	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	33	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.541
544bad4e-48ba-4e7d-aa0e-e3f6559d67df	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	34	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.543
bc2710b0-f2eb-48c2-930c-bc803958d986	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	35	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.544
6abebaad-e4ee-411e-8c2a-d9c5525227b2	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	36	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.546
535f5b6a-aaec-4963-a345-4eaf840736de	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	37	WATCH	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.547
c400ce42-9e4e-45fa-9280-e27bb611eb4d	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	38	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.549
80ab723b-76e2-42b8-a5ae-dc6d5dd791be	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	41	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.556
ff606257-0a1e-4a99-bb9d-304e17456e75	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	42	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.557
b6104866-ee37-4110-b831-f4edab7d2788	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	43	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.559
6bab7e23-5ba7-4ace-8199-0db370189aad	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	44	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.561
42907a1b-e8a1-4b71-9525-8a6761fe67de	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	45	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.563
2f0b9c7f-39e7-4547-b5fe-b7acc7f0fdbf	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	46	FILLING	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.566
31326bbe-3282-4aea-a339-a5d6ba323b5f	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	47	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.571
45a899c4-13a9-47e7-a4da-c03dcdc70475	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	48	HEALTHY	Synthetic chart observation; not a real clinical record.	2026-11-30 06:17:56.572
\.


--
-- Data for Name: user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt", "isDemo") FROM stdin;
seed-core-user-andrea	Andrea Reyes	andrea.demo@example.invalid	t	\N	2026-11-28 04:27:06.817	2026-11-28 04:27:06.817	f
seed-core-user-alex	Alex Demo	alex.demo@example.invalid	t	\N	2026-11-28 04:27:06.945	2026-11-28 04:27:06.945	f
seed-core-user-jamie	Jamie Demo	jamie.demo@example.invalid	t	\N	2026-11-28 04:27:07.024	2026-11-28 04:27:07.024	f
2cd3ed7c-f829-4ecf-831b-b0e96c617917	Andrea Reyes	demo-login-2cd3ed7c-f829-4ecf-831b-b0e96c617917@example.invalid	t	\N	2026-11-30 03:51:02.837	2026-11-30 03:51:02.837	t
063d5b1f-c3a0-487d-800f-468b3f9c0cde	Andrea Reyes	demo-login-063d5b1f-c3a0-487d-800f-468b3f9c0cde@example.invalid	t	\N	2026-11-30 03:51:04.125	2026-11-30 03:51:04.125	t
26cb1233-09b8-4d5c-bf64-43dbdb718cec	Andrea Reyes	demo-login-26cb1233-09b8-4d5c-bf64-43dbdb718cec@example.invalid	t	\N	2026-11-30 03:52:52.819	2026-11-30 03:52:52.819	t
9ba8192e-6e26-4f02-854e-595055bfad59	Andrea Reyes	demo-login-9ba8192e-6e26-4f02-854e-595055bfad59@example.invalid	t	\N	2026-11-30 03:53:16.667	2026-11-30 03:53:16.667	t
e4a98465-93ad-4b72-846c-03ab2b71f7a2	Andrea Reyes	demo-login-e4a98465-93ad-4b72-846c-03ab2b71f7a2@example.invalid	t	\N	2026-11-28 08:05:04.814	2026-11-28 08:05:04.814	t
f6784f34-a9a4-4a5e-8484-8164647bc2ad	Andrea Reyes	demo-login-f6784f34-a9a4-4a5e-8484-8164647bc2ad@example.invalid	t	\N	2026-11-28 08:07:06.748	2026-11-28 08:07:06.748	t
4da6d8e1-1746-44c8-ac56-e8d3fc919476	Andrea Reyes	demo-login-4da6d8e1-1746-44c8-ac56-e8d3fc919476@example.invalid	t	\N	2026-11-30 03:55:09.278	2026-11-30 03:55:09.278	t
d11c6b3a-08cf-4735-8740-766cfc8606d6	Andrea Reyes	demo-login-d11c6b3a-08cf-4735-8740-766cfc8606d6@example.invalid	t	\N	2026-11-30 03:55:09.987	2026-11-30 03:55:09.987	t
6b1af412-b7e7-43f0-aa80-423fe213a16c	Andrea Reyes	demo-login-6b1af412-b7e7-43f0-aa80-423fe213a16c@example.invalid	t	\N	2026-11-30 03:58:23.556	2026-11-30 03:58:23.556	t
8f94cb85-5b54-4b5a-affc-d07300fef7c3	Andrea Reyes	demo-login-8f94cb85-5b54-4b5a-affc-d07300fef7c3@example.invalid	t	\N	2026-11-30 03:58:50.724	2026-11-30 03:58:50.724	t
8b3a046b-2f68-4016-9711-c634ad3899a9	Andrea Reyes	demo-login-8b3a046b-2f68-4016-9711-c634ad3899a9@example.invalid	t	\N	2026-11-28 08:26:24.613	2026-11-28 08:26:24.613	t
c86c251f-b6fc-4e74-ad4d-70f7660376ed	Andrea Reyes	demo-login-c86c251f-b6fc-4e74-ad4d-70f7660376ed@example.invalid	t	\N	2026-11-30 02:44:26.044	2026-11-30 02:44:26.044	t
\.


--
-- Data for Name: verification; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.verification (id, identifier, value, "expiresAt", "createdAt", "updatedAt") FROM stdin;
demo-entry-rate:29930877	demo-entry-rate	3	2026-11-28 07:59:33.321	2026-11-28 07:57:33.495	2026-11-28 07:57:34.21
demo-entry-rate:29930879	demo-entry-rate	1	2026-11-28 08:01:16.839	2026-11-28 07:59:17.084	2026-11-28 07:59:17.084
demo-entry-rate:29930880	demo-entry-rate	3	2026-11-28 08:02:10.358	2026-11-28 08:00:10.375	2026-11-28 08:00:52.37
demo-entry-rate:29930885	demo-entry-rate	1	2026-11-28 08:07:04.69	2026-11-28 08:05:04.707	2026-11-28 08:05:04.707
demo-entry-rate:29930887	demo-entry-rate	4	2026-11-28 08:09:01.154	2026-11-28 08:07:01.17	2026-11-28 08:07:07.567
demo-entry-rate:29930901	demo-entry-rate	2	2026-11-28 08:23:11.011	2026-11-28 08:21:11.026	2026-11-28 08:21:14.658
demo-entry-rate:29930905	demo-entry-rate	1	2026-11-28 08:27:13.343	2026-11-28 08:25:13.482	2026-11-28 08:25:13.482
demo-entry-rate:29930906	demo-entry-rate	2	2026-11-28 08:28:24.497	2026-11-28 08:26:24.501	2026-11-28 08:26:46.93
demo-entry-rate:29930909	demo-entry-rate	1	2026-11-28 08:31:36.813	2026-11-28 08:29:36.829	2026-11-28 08:29:36.829
demo-entry-rate:29933420	demo-entry-rate	1	2026-11-30 02:22:40.697	2026-11-30 02:20:40.877	2026-11-30 02:20:40.877
demo-entry-rate:29933421	demo-entry-rate	1	2026-11-30 02:23:33.381	2026-11-30 02:21:33.401	2026-11-30 02:21:33.401
demo-entry-rate:29933422	demo-entry-rate	1	2026-11-30 02:24:55.052	2026-11-30 02:22:55.067	2026-11-30 02:22:55.067
demo-entry-rate:29933423	demo-entry-rate	1	2026-11-30 02:25:50.497	2026-11-30 02:23:50.612	2026-11-30 02:23:50.612
demo-entry-rate:29933432	demo-entry-rate	1	2026-11-30 02:34:58.916	2026-11-30 02:32:59.055	2026-11-30 02:32:59.055
demo-entry-rate:29933444	demo-entry-rate	2	2026-11-30 02:46:25.939	2026-11-30 02:44:25.944	2026-11-30 02:44:47.411
demo-entry-rate:29933445	demo-entry-rate	1	2026-11-30 02:47:53.686	2026-11-30 02:45:53.763	2026-11-30 02:45:53.763
demo-entry-rate:29933460	demo-entry-rate	1	2026-11-30 03:02:28.894	2026-11-30 03:00:28.918	2026-11-30 03:00:28.918
demo-entry-rate:29933461	demo-entry-rate	1	2026-11-30 03:03:24.694	2026-11-30 03:01:24.732	2026-11-30 03:01:24.732
demo-entry-rate:29933462	demo-entry-rate	2	2026-11-30 03:04:20.573	2026-11-30 03:02:20.677	2026-11-30 03:02:30.882
demo-entry-rate:29933475	demo-entry-rate	2	2026-11-30 03:17:09.03	2026-11-30 03:15:09.047	2026-11-30 03:15:56.44
demo-entry-rate:29933482	demo-entry-rate	1	2026-11-30 03:24:48.866	2026-11-30 03:22:48.883	2026-11-30 03:22:48.883
demo-entry-rate:29933492	demo-entry-rate	1	2026-11-30 03:34:29.16	2026-11-30 03:32:29.178	2026-11-30 03:32:29.178
demo-entry-rate:29933493	demo-entry-rate	1	2026-11-30 03:35:21.17	2026-11-30 03:33:21.189	2026-11-30 03:33:21.189
demo-entry-rate:29933494	demo-entry-rate	1	2026-11-30 03:36:00.147	2026-11-30 03:34:00.157	2026-11-30 03:34:00.157
demo-entry-rate:29933507	demo-entry-rate	1	2026-11-30 03:49:51.462	2026-11-30 03:47:51.476	2026-11-30 03:47:51.476
demo-entry-rate:29933509	demo-entry-rate	2	2026-11-30 03:51:08.598	2026-11-30 03:49:08.606	2026-11-30 03:49:43.01
demo-entry-rate:29933510	demo-entry-rate	2	2026-11-30 03:52:18.653	2026-11-30 03:50:18.658	2026-11-30 03:50:55.429
demo-entry-rate:29933511	demo-entry-rate	2	2026-11-30 03:53:02.566	2026-11-30 03:51:02.579	2026-11-30 03:51:04.002
demo-entry-rate:29933512	demo-entry-rate	1	2026-11-30 03:54:52.711	2026-11-30 03:52:52.717	2026-11-30 03:52:52.717
demo-entry-rate:29933513	demo-entry-rate	1	2026-11-30 03:55:16.343	2026-11-30 03:53:16.545	2026-11-30 03:53:16.545
demo-entry-rate:29933514	demo-entry-rate	1	2026-11-30 03:56:59.652	2026-11-30 03:54:59.714	2026-11-30 03:54:59.714
demo-entry-rate:29933515	demo-entry-rate	2	2026-11-30 03:57:09.074	2026-11-30 03:55:09.086	2026-11-30 03:55:09.858
demo-entry-rate:29933518	demo-entry-rate	2	2026-11-30 04:00:23.404	2026-11-30 03:58:23.416	2026-11-30 03:58:50.612
demo-entry-rate:29933657	demo-entry-rate	1	2026-11-30 06:19:43.115	2026-11-30 06:17:43.206	2026-11-30 06:17:43.206
demo-entry-rate:29933659	demo-entry-rate	2	2026-11-30 06:21:35.137	2026-11-30 06:19:35.148	2026-11-30 06:19:39.45
\.


--
-- Data for Name: visit_summary; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.visit_summary (id, "clinicId", "patientId", "appointmentId", title, description, "dentistNote", aftercare, "occurredAt", currency, "totalMinor", "isSynthetic", source, "consentSource", "consentVersion", "authorName", version, "createdAt") FROM stdin;
seed-core-visit-filling	seed-core-clinic	seed-core-patient-andrea	seed-core-appointment-past-filling	Composite filling, tooth 26 — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-07-01 07:00:00+07	PHP	180000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Maria Santos	1	2026-11-30 03:40:42.711+07
seed-core-visit-cleaning	seed-core-clinic	seed-core-patient-andrea	seed-core-appointment-past-cleaning	Cleaning and examination — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-10-14 03:45:00+07	PHP	200000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Paolo Lim	1	2026-11-30 03:40:42.745+07
727a3f29-8485-4cbb-aa7b-5f66ea6ad262	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	860831a3-ebd9-413f-9965-ab37976af2fc	Composite filling, tooth 26 — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-07-03 07:00:00+07	PHP	180000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Maria Santos	1	2026-11-30 03:52:54.276+07
53e6bab3-805d-4236-8f97-82be544df662	f244639d-8b8f-4f48-a548-611bb0acd4bf	eb029376-3d1c-4fc8-ac2e-5148149da615	10b82ddb-47e2-4726-adae-d5779d04d8ba	Cleaning and examination — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-10-16 03:45:00+07	PHP	200000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Paolo Lim	1	2026-11-30 03:52:54.304+07
14ade72b-9fce-499d-b0c3-46e2717b9b11	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	b7c712ec-fc8c-4a64-8f9a-86ce6a03590d	Composite filling, tooth 26 — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-07-03 07:00:00+07	PHP	180000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Maria Santos	1	2026-11-30 03:53:19.118+07
70c0bc9c-730e-42b6-8d14-04d52ebd8d71	0adf2741-5aac-40b9-b8ad-0dc6a29ac9c9	9c81aa17-a5ce-4bdd-b121-e656c85e8169	bc4d9464-1ef7-4872-990f-18b0d5096d2f	Cleaning and examination — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-10-16 03:45:00+07	PHP	200000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Paolo Lim	1	2026-11-30 03:53:19.162+07
fb212a27-f671-4188-bd00-8188fb8c06bb	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	f890f52f-f423-4ba7-bc46-41cdc0fc08bb	Composite filling, tooth 26 — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-07-03 07:00:00+07	PHP	180000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Maria Santos	1	2026-11-30 03:58:33.873+07
6dde6ea7-cc74-4a1e-a66f-6f259488d018	977d92e1-3eb3-4f76-852c-f188c3948894	0b548232-4ad6-4640-88be-2f87dc4ebc26	05b044f7-5e52-4e11-baca-54bfb2448048	Cleaning and examination — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-10-16 03:45:00+07	PHP	200000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Paolo Lim	1	2026-11-30 03:58:33.906+07
c9d89cc5-1302-44b4-b51a-9e8779be3779	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	51f926b0-2bd4-447f-a320-08158205f3e2	Composite filling, tooth 26 — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-07-03 07:00:00+07	PHP	180000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Maria Santos	1	2026-11-30 06:17:56.575+07
63ba4211-f2d4-47cf-af6d-78c8a28181c3	83c255dd-b031-4b74-b159-8875d140728c	0c4d846b-51d4-4096-a7ba-541e2ab7cd36	6be56829-2558-4046-9b19-c5041857a0e4	Cleaning and examination — synthetic demo	Synthetic visit summary for demonstration only. No real patient treatment is represented.	Synthetic clinician note: monitor teeth 36 and 37 at the next examination.	[{"title": "Demo aftercare placeholder", "description": "For demonstration only. Ask your treating clinician for actual aftercare instructions."}]	2026-10-16 03:45:00+07	PHP	200000	t	synthetic-clinical-seed:v1	DEMO_FIXTURE — not evidence of patient consent	synthetic-clinical-v1	Dr. Paolo Lim	1	2026-11-30 06:17:56.616+07
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: account account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT account_pkey PRIMARY KEY (id);


--
-- Name: agreement_acceptance agreement_acceptance_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agreement_acceptance
    ADD CONSTRAINT agreement_acceptance_pkey PRIMARY KEY (id);


--
-- Name: agreement_version agreement_version_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agreement_version
    ADD CONSTRAINT agreement_version_pkey PRIMARY KEY (id);


--
-- Name: appointment appointment_dentist_no_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment
    ADD CONSTRAINT appointment_dentist_no_overlap EXCLUDE USING gist ("clinicId" WITH =, "dentistId" WITH =, tstzrange("blockedStartsAt", "blockedEndsAt", '[)'::text) WITH &&) WHERE ((status <> 'CANCELLED'::public."AppointmentStatus")) DEFERRABLE;


--
-- Name: appointment_event appointment_event_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_event
    ADD CONSTRAINT appointment_event_pkey PRIMARY KEY (id);


--
-- Name: appointment appointment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment
    ADD CONSTRAINT appointment_pkey PRIMARY KEY (id);


--
-- Name: availability_rule availability_rule_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.availability_rule
    ADD CONSTRAINT availability_rule_pkey PRIMARY KEY (id);


--
-- Name: clinic clinic_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinic
    ADD CONSTRAINT clinic_pkey PRIMARY KEY (id);


--
-- Name: clinical_audit clinical_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_audit
    ADD CONSTRAINT clinical_audit_pkey PRIMARY KEY (id);


--
-- Name: clinical_payment clinical_payment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_payment
    ADD CONSTRAINT clinical_payment_pkey PRIMARY KEY (id);


--
-- Name: clinical_receipt clinical_receipt_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_receipt
    ADD CONSTRAINT clinical_receipt_pkey PRIMARY KEY (id);


--
-- Name: clinical_treatment clinical_treatment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_treatment
    ADD CONSTRAINT clinical_treatment_pkey PRIMARY KEY (id);


--
-- Name: demo_workspace demo_workspace_clinicId_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_workspace
    ADD CONSTRAINT "demo_workspace_clinicId_key" UNIQUE ("clinicId");


--
-- Name: demo_workspace demo_workspace_ownerUserId_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_workspace
    ADD CONSTRAINT "demo_workspace_ownerUserId_key" UNIQUE ("ownerUserId");


--
-- Name: demo_workspace demo_workspace_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_workspace
    ADD CONSTRAINT demo_workspace_pkey PRIMARY KEY (id);


--
-- Name: demo_workspace demo_workspace_sessionId_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_workspace
    ADD CONSTRAINT "demo_workspace_sessionId_key" UNIQUE ("sessionId");


--
-- Name: dentist dentist_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dentist
    ADD CONSTRAINT dentist_pkey PRIMARY KEY (id);


--
-- Name: dentist_service dentist_service_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dentist_service
    ADD CONSTRAINT dentist_service_pkey PRIMARY KEY ("clinicId", "dentistId", "serviceId");


--
-- Name: emergency_contact emergency_contact_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.emergency_contact
    ADD CONSTRAINT emergency_contact_pkey PRIMARY KEY (id);


--
-- Name: health_profile_change health_profile_change_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_profile_change
    ADD CONSTRAINT health_profile_change_pkey PRIMARY KEY (id);


--
-- Name: health_profile health_profile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_profile
    ADD CONSTRAINT health_profile_pkey PRIMARY KEY (id);


--
-- Name: medical_file medical_file_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_file
    ADD CONSTRAINT medical_file_pkey PRIMARY KEY (id);


--
-- Name: onboarding_draft onboarding_draft_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.onboarding_draft
    ADD CONSTRAINT onboarding_draft_pkey PRIMARY KEY (id);


--
-- Name: patient patient_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient
    ADD CONSTRAINT patient_pkey PRIMARY KEY (id);


--
-- Name: prescription prescription_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescription
    ADD CONSTRAINT prescription_pkey PRIMARY KEY (id);


--
-- Name: schedule_exception schedule_exception_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exception
    ADD CONSTRAINT schedule_exception_pkey PRIMARY KEY (id);


--
-- Name: service service_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service
    ADD CONSTRAINT service_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (id);


--
-- Name: tooth_history tooth_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tooth_history
    ADD CONSTRAINT tooth_history_pkey PRIMARY KEY (id);


--
-- Name: tooth_record tooth_record_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tooth_record
    ADD CONSTRAINT tooth_record_pkey PRIMARY KEY (id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (id);


--
-- Name: verification verification_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification
    ADD CONSTRAINT verification_pkey PRIMARY KEY (id);


--
-- Name: visit_summary visit_summary_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visit_summary
    ADD CONSTRAINT visit_summary_pkey PRIMARY KEY (id);


--
-- Name: account_providerId_accountId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "account_providerId_accountId_key" ON public.account USING btree ("providerId", "accountId");


--
-- Name: account_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "account_userId_idx" ON public.account USING btree ("userId");


--
-- Name: agreement_acceptance_agreementVersionId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "agreement_acceptance_agreementVersionId_idx" ON public.agreement_acceptance USING btree ("agreementVersionId");


--
-- Name: agreement_acceptance_one_current_per_version; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX agreement_acceptance_one_current_per_version ON public.agreement_acceptance USING btree ("patientId", "agreementVersionId") WHERE ("withdrawnAt" IS NULL);


--
-- Name: agreement_acceptance_patientId_acceptedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "agreement_acceptance_patientId_acceptedAt_idx" ON public.agreement_acceptance USING btree ("patientId", "acceptedAt");


--
-- Name: agreement_acceptance_patientId_idempotencyKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "agreement_acceptance_patientId_idempotencyKey_key" ON public.agreement_acceptance USING btree ("patientId", "idempotencyKey");


--
-- Name: agreement_version_clinicId_version_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "agreement_version_clinicId_version_key" ON public.agreement_version USING btree ("clinicId", version);


--
-- Name: agreement_version_id_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "agreement_version_id_clinicId_key" ON public.agreement_version USING btree (id, "clinicId");


--
-- Name: agreement_version_one_active_per_clinic; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX agreement_version_one_active_per_clinic ON public.agreement_version USING btree ("clinicId") WHERE "isActive";


--
-- Name: appointment_clinicId_status_startsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "appointment_clinicId_status_startsAt_idx" ON public.appointment USING btree ("clinicId", status, "startsAt");


--
-- Name: appointment_dentistId_startsAt_endsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "appointment_dentistId_startsAt_endsAt_idx" ON public.appointment USING btree ("dentistId", "startsAt", "endsAt");


--
-- Name: appointment_event_actorUserId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "appointment_event_actorUserId_idx" ON public.appointment_event USING btree ("actorUserId");


--
-- Name: appointment_event_appointmentId_version_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "appointment_event_appointmentId_version_key" ON public.appointment_event USING btree ("appointmentId", version);


--
-- Name: appointment_event_clinicId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "appointment_event_clinicId_createdAt_idx" ON public.appointment_event USING btree ("clinicId", "createdAt");


--
-- Name: appointment_id_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "appointment_id_clinicId_key" ON public.appointment USING btree (id, "clinicId");


--
-- Name: appointment_id_patientId_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "appointment_id_patientId_clinicId_key" ON public.appointment USING btree (id, "patientId", "clinicId");


--
-- Name: appointment_patientId_idempotencyKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "appointment_patientId_idempotencyKey_key" ON public.appointment USING btree ("patientId", "idempotencyKey");


--
-- Name: appointment_patientId_startsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "appointment_patientId_startsAt_idx" ON public.appointment USING btree ("patientId", "startsAt");


--
-- Name: appointment_reference_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX appointment_reference_key ON public.appointment USING btree (reference);


--
-- Name: availability_rule_clinicId_dentistId_dayOfWeek_isActive_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "availability_rule_clinicId_dentistId_dayOfWeek_isActive_idx" ON public.availability_rule USING btree ("clinicId", "dentistId", "dayOfWeek", "isActive");


--
-- Name: availability_rule_clinicId_dentistId_dayOfWeek_startMinute__key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "availability_rule_clinicId_dentistId_dayOfWeek_startMinute__key" ON public.availability_rule USING btree ("clinicId", "dentistId", "dayOfWeek", "startMinute", "endMinute");


--
-- Name: clinic_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX clinic_slug_key ON public.clinic USING btree (slug);


--
-- Name: clinical_audit_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "clinical_audit_clinicId_idx" ON public.clinical_audit USING btree ("clinicId");


--
-- Name: clinical_audit_visitId_version_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "clinical_audit_visitId_version_key" ON public.clinical_audit USING btree ("visitId", version);


--
-- Name: clinical_payment_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "clinical_payment_clinicId_idx" ON public.clinical_payment USING btree ("clinicId");


--
-- Name: clinical_payment_id_visitId_patientId_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "clinical_payment_id_visitId_patientId_clinicId_key" ON public.clinical_payment USING btree (id, "visitId", "patientId", "clinicId");


--
-- Name: clinical_payment_visitId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "clinical_payment_visitId_idx" ON public.clinical_payment USING btree ("visitId");


--
-- Name: clinical_receipt_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "clinical_receipt_clinicId_idx" ON public.clinical_receipt USING btree ("clinicId");


--
-- Name: clinical_receipt_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX clinical_receipt_number_key ON public.clinical_receipt USING btree (number);


--
-- Name: clinical_receipt_paymentId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "clinical_receipt_paymentId_key" ON public.clinical_receipt USING btree ("paymentId");


--
-- Name: clinical_receipt_paymentId_visitId_patientId_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "clinical_receipt_paymentId_visitId_patientId_clinicId_key" ON public.clinical_receipt USING btree ("paymentId", "visitId", "patientId", "clinicId");


--
-- Name: clinical_receipt_visitId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "clinical_receipt_visitId_idx" ON public.clinical_receipt USING btree ("visitId");


--
-- Name: clinical_treatment_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "clinical_treatment_clinicId_idx" ON public.clinical_treatment USING btree ("clinicId");


--
-- Name: clinical_treatment_visitId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "clinical_treatment_visitId_idx" ON public.clinical_treatment USING btree ("visitId");


--
-- Name: demo_workspace_expiresAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "demo_workspace_expiresAt_idx" ON public.demo_workspace USING btree ("expiresAt");


--
-- Name: dentist_clinicId_isActive_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "dentist_clinicId_isActive_idx" ON public.dentist USING btree ("clinicId", "isActive");


--
-- Name: dentist_clinicId_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "dentist_clinicId_slug_key" ON public.dentist USING btree ("clinicId", slug);


--
-- Name: dentist_id_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "dentist_id_clinicId_key" ON public.dentist USING btree (id, "clinicId");


--
-- Name: dentist_service_serviceId_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "dentist_service_serviceId_clinicId_idx" ON public.dentist_service USING btree ("serviceId", "clinicId");


--
-- Name: emergency_contact_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "emergency_contact_clinicId_idx" ON public.emergency_contact USING btree ("clinicId");


--
-- Name: emergency_contact_patientId_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "emergency_contact_patientId_clinicId_key" ON public.emergency_contact USING btree ("patientId", "clinicId");


--
-- Name: emergency_contact_patientId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "emergency_contact_patientId_key" ON public.emergency_contact USING btree ("patientId");


--
-- Name: health_profile_change_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "health_profile_change_clinicId_idx" ON public.health_profile_change USING btree ("clinicId");


--
-- Name: health_profile_change_patientId_requestKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "health_profile_change_patientId_requestKey_key" ON public.health_profile_change USING btree ("patientId", "requestKey");


--
-- Name: health_profile_change_patientId_version_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "health_profile_change_patientId_version_key" ON public.health_profile_change USING btree ("patientId", version);


--
-- Name: health_profile_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "health_profile_clinicId_idx" ON public.health_profile USING btree ("clinicId");


--
-- Name: health_profile_patientId_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "health_profile_patientId_clinicId_key" ON public.health_profile USING btree ("patientId", "clinicId");


--
-- Name: health_profile_patientId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "health_profile_patientId_key" ON public.health_profile USING btree ("patientId");


--
-- Name: medical_file_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "medical_file_clinicId_idx" ON public.medical_file USING btree ("clinicId");


--
-- Name: medical_file_storageKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "medical_file_storageKey_key" ON public.medical_file USING btree ("storageKey");


--
-- Name: medical_file_visitId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "medical_file_visitId_idx" ON public.medical_file USING btree ("visitId");


--
-- Name: onboarding_draft_clinicId_updatedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "onboarding_draft_clinicId_updatedAt_idx" ON public.onboarding_draft USING btree ("clinicId", "updatedAt");


--
-- Name: onboarding_draft_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "onboarding_draft_userId_key" ON public.onboarding_draft USING btree ("userId");


--
-- Name: patient_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "patient_clinicId_idx" ON public.patient USING btree ("clinicId");


--
-- Name: patient_clinicId_patientNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "patient_clinicId_patientNumber_key" ON public.patient USING btree ("clinicId", "patientNumber");


--
-- Name: patient_id_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "patient_id_clinicId_key" ON public.patient USING btree (id, "clinicId");


--
-- Name: patient_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "patient_userId_key" ON public.patient USING btree ("userId");


--
-- Name: prescription_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "prescription_clinicId_idx" ON public.prescription USING btree ("clinicId");


--
-- Name: prescription_visitId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "prescription_visitId_idx" ON public.prescription USING btree ("visitId");


--
-- Name: schedule_exception_clinicId_startsAt_endsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "schedule_exception_clinicId_startsAt_endsAt_idx" ON public.schedule_exception USING btree ("clinicId", "startsAt", "endsAt");


--
-- Name: schedule_exception_dentistId_startsAt_endsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "schedule_exception_dentistId_startsAt_endsAt_idx" ON public.schedule_exception USING btree ("dentistId", "startsAt", "endsAt");


--
-- Name: service_clinicId_isActive_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "service_clinicId_isActive_idx" ON public.service USING btree ("clinicId", "isActive");


--
-- Name: service_clinicId_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "service_clinicId_slug_key" ON public.service USING btree ("clinicId", slug);


--
-- Name: service_id_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "service_id_clinicId_key" ON public.service USING btree (id, "clinicId");


--
-- Name: session_expiresAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "session_expiresAt_idx" ON public.session USING btree ("expiresAt");


--
-- Name: session_token_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX session_token_key ON public.session USING btree (token);


--
-- Name: session_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "session_userId_idx" ON public.session USING btree ("userId");


--
-- Name: tooth_history_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "tooth_history_clinicId_idx" ON public.tooth_history USING btree ("clinicId");


--
-- Name: tooth_history_toothRecordId_recordedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "tooth_history_toothRecordId_recordedAt_idx" ON public.tooth_history USING btree ("toothRecordId", "recordedAt");


--
-- Name: tooth_record_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "tooth_record_clinicId_idx" ON public.tooth_record USING btree ("clinicId");


--
-- Name: tooth_record_id_patientId_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "tooth_record_id_patientId_clinicId_key" ON public.tooth_record USING btree (id, "patientId", "clinicId");


--
-- Name: tooth_record_patientId_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "tooth_record_patientId_number_key" ON public.tooth_record USING btree ("patientId", number);


--
-- Name: user_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX user_email_key ON public."user" USING btree (email);


--
-- Name: verification_expiresAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "verification_expiresAt_idx" ON public.verification USING btree ("expiresAt");


--
-- Name: verification_identifier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_identifier_idx ON public.verification USING btree (identifier);


--
-- Name: visit_summary_appointmentId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "visit_summary_appointmentId_key" ON public.visit_summary USING btree ("appointmentId");


--
-- Name: visit_summary_appointmentId_patientId_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "visit_summary_appointmentId_patientId_clinicId_key" ON public.visit_summary USING btree ("appointmentId", "patientId", "clinicId");


--
-- Name: visit_summary_clinicId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "visit_summary_clinicId_idx" ON public.visit_summary USING btree ("clinicId");


--
-- Name: visit_summary_id_patientId_clinicId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "visit_summary_id_patientId_clinicId_key" ON public.visit_summary USING btree (id, "patientId", "clinicId");


--
-- Name: visit_summary_patientId_occurredAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "visit_summary_patientId_occurredAt_idx" ON public.visit_summary USING btree ("patientId", "occurredAt");


--
-- Name: agreement_acceptance agreement_acceptance_preserve_signature; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER agreement_acceptance_preserve_signature BEFORE INSERT OR UPDATE ON public.agreement_acceptance FOR EACH ROW EXECUTE FUNCTION public.onboarding_validate_acceptance();


--
-- Name: agreement_version agreement_version_preserve_published; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER agreement_version_preserve_published BEFORE UPDATE ON public.agreement_version FOR EACH ROW EXECUTE FUNCTION public.onboarding_preserve_agreement_version();


--
-- Name: appointment clinical_appointment_status; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER clinical_appointment_status BEFORE UPDATE ON public.appointment FOR EACH ROW EXECUTE FUNCTION public.clinical_preserve_completed_appointment();


--
-- Name: clinical_audit clinical_audit_consistency; Type: TRIGGER; Schema: public; Owner: -
--

CREATE CONSTRAINT TRIGGER clinical_audit_consistency AFTER INSERT OR DELETE OR UPDATE ON public.clinical_audit DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.clinical_validate_visit();


--
-- Name: clinical_payment clinical_payment_consistency; Type: TRIGGER; Schema: public; Owner: -
--

CREATE CONSTRAINT TRIGGER clinical_payment_consistency AFTER INSERT OR DELETE OR UPDATE ON public.clinical_payment DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.clinical_validate_visit();


--
-- Name: clinical_receipt clinical_receipt_consistency; Type: TRIGGER; Schema: public; Owner: -
--

CREATE CONSTRAINT TRIGGER clinical_receipt_consistency AFTER INSERT OR DELETE OR UPDATE ON public.clinical_receipt DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.clinical_validate_visit();


--
-- Name: clinical_treatment clinical_treatment_consistency; Type: TRIGGER; Schema: public; Owner: -
--

CREATE CONSTRAINT TRIGGER clinical_treatment_consistency AFTER INSERT OR DELETE OR UPDATE ON public.clinical_treatment DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.clinical_validate_visit();


--
-- Name: visit_summary clinical_visit_consistency; Type: TRIGGER; Schema: public; Owner: -
--

CREATE CONSTRAINT TRIGGER clinical_visit_consistency AFTER INSERT OR DELETE OR UPDATE ON public.visit_summary DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.clinical_validate_visit();


--
-- Name: demo_workspace demo_workspace_binding; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER demo_workspace_binding BEFORE INSERT OR UPDATE ON public.demo_workspace FOR EACH ROW EXECUTE FUNCTION public.validate_demo_workspace();


--
-- Name: account account_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: agreement_acceptance agreement_acceptance_agreementVersionId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agreement_acceptance
    ADD CONSTRAINT "agreement_acceptance_agreementVersionId_clinicId_fkey" FOREIGN KEY ("agreementVersionId", "clinicId") REFERENCES public.agreement_version(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: agreement_acceptance agreement_acceptance_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agreement_acceptance
    ADD CONSTRAINT "agreement_acceptance_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES public.patient(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: agreement_version agreement_version_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agreement_version
    ADD CONSTRAINT "agreement_version_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES public.clinic(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointment appointment_clinicId_dentistId_serviceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment
    ADD CONSTRAINT "appointment_clinicId_dentistId_serviceId_fkey" FOREIGN KEY ("clinicId", "dentistId", "serviceId") REFERENCES public.dentist_service("clinicId", "dentistId", "serviceId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointment appointment_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment
    ADD CONSTRAINT "appointment_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES public.clinic(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointment appointment_dentistId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment
    ADD CONSTRAINT "appointment_dentistId_clinicId_fkey" FOREIGN KEY ("dentistId", "clinicId") REFERENCES public.dentist(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointment_event appointment_event_actorUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_event
    ADD CONSTRAINT "appointment_event_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: appointment_event appointment_event_appointmentId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_event
    ADD CONSTRAINT "appointment_event_appointmentId_clinicId_fkey" FOREIGN KEY ("appointmentId", "clinicId") REFERENCES public.appointment(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointment appointment_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment
    ADD CONSTRAINT "appointment_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES public.patient(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointment appointment_serviceId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment
    ADD CONSTRAINT "appointment_serviceId_clinicId_fkey" FOREIGN KEY ("serviceId", "clinicId") REFERENCES public.service(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: availability_rule availability_rule_dentistId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.availability_rule
    ADD CONSTRAINT "availability_rule_dentistId_clinicId_fkey" FOREIGN KEY ("dentistId", "clinicId") REFERENCES public.dentist(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: clinical_audit clinical_audit_visitId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_audit
    ADD CONSTRAINT "clinical_audit_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES public.visit_summary(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: clinical_payment clinical_payment_visitId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_payment
    ADD CONSTRAINT "clinical_payment_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES public.visit_summary(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: clinical_receipt clinical_receipt_paymentId_visitId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_receipt
    ADD CONSTRAINT "clinical_receipt_paymentId_visitId_patientId_clinicId_fkey" FOREIGN KEY ("paymentId", "visitId", "patientId", "clinicId") REFERENCES public.clinical_payment(id, "visitId", "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: clinical_receipt clinical_receipt_visitId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_receipt
    ADD CONSTRAINT "clinical_receipt_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES public.visit_summary(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: clinical_treatment clinical_treatment_toothRecordId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_treatment
    ADD CONSTRAINT "clinical_treatment_toothRecordId_patientId_clinicId_fkey" FOREIGN KEY ("toothRecordId", "patientId", "clinicId") REFERENCES public.tooth_record(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: clinical_treatment clinical_treatment_visitId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clinical_treatment
    ADD CONSTRAINT "clinical_treatment_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES public.visit_summary(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: demo_workspace demo_workspace_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_workspace
    ADD CONSTRAINT "demo_workspace_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES public.clinic(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: demo_workspace demo_workspace_ownerUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_workspace
    ADD CONSTRAINT "demo_workspace_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: demo_workspace demo_workspace_sessionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_workspace
    ADD CONSTRAINT "demo_workspace_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES public.session(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: dentist dentist_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dentist
    ADD CONSTRAINT "dentist_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES public.clinic(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: dentist_service dentist_service_dentistId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dentist_service
    ADD CONSTRAINT "dentist_service_dentistId_clinicId_fkey" FOREIGN KEY ("dentistId", "clinicId") REFERENCES public.dentist(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: dentist_service dentist_service_serviceId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dentist_service
    ADD CONSTRAINT "dentist_service_serviceId_clinicId_fkey" FOREIGN KEY ("serviceId", "clinicId") REFERENCES public.service(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: emergency_contact emergency_contact_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.emergency_contact
    ADD CONSTRAINT "emergency_contact_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES public.patient(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: health_profile_change health_profile_change_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_profile_change
    ADD CONSTRAINT "health_profile_change_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES public.patient(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: health_profile health_profile_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_profile
    ADD CONSTRAINT "health_profile_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES public.patient(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: medical_file medical_file_visitId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_file
    ADD CONSTRAINT "medical_file_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES public.visit_summary(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: onboarding_draft onboarding_draft_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.onboarding_draft
    ADD CONSTRAINT "onboarding_draft_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES public.clinic(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: onboarding_draft onboarding_draft_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.onboarding_draft
    ADD CONSTRAINT "onboarding_draft_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: patient patient_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient
    ADD CONSTRAINT "patient_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES public.clinic(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: patient patient_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient
    ADD CONSTRAINT "patient_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: prescription prescription_visitId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescription
    ADD CONSTRAINT "prescription_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES public.visit_summary(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: schedule_exception schedule_exception_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exception
    ADD CONSTRAINT "schedule_exception_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES public.clinic(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: schedule_exception schedule_exception_dentistId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exception
    ADD CONSTRAINT "schedule_exception_dentistId_clinicId_fkey" FOREIGN KEY ("dentistId", "clinicId") REFERENCES public.dentist(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: service service_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service
    ADD CONSTRAINT "service_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES public.clinic(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: session session_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tooth_history tooth_history_toothRecordId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tooth_history
    ADD CONSTRAINT "tooth_history_toothRecordId_patientId_clinicId_fkey" FOREIGN KEY ("toothRecordId", "patientId", "clinicId") REFERENCES public.tooth_record(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: tooth_history tooth_history_visitId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tooth_history
    ADD CONSTRAINT "tooth_history_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES public.visit_summary(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: tooth_record tooth_record_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tooth_record
    ADD CONSTRAINT "tooth_record_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES public.patient(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: visit_summary visit_summary_appointmentId_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visit_summary
    ADD CONSTRAINT "visit_summary_appointmentId_patientId_clinicId_fkey" FOREIGN KEY ("appointmentId", "patientId", "clinicId") REFERENCES public.appointment(id, "patientId", "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: visit_summary visit_summary_patientId_clinicId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visit_summary
    ADD CONSTRAINT "visit_summary_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES public.patient(id, "clinicId") ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict 6paXKLgvh9DMds8oe1CEUmQnhne2RtXQSAgYg0JOolkam3Ng6gCZZ1ys2gKYatk

