--
-- PostgreSQL database dump
--

\restrict 9KXXOKIx756P7O8qQ9xic1vf0Dxyf5twiNeCaOCZWLYRzUg9ma0sX3fTyJX6AjV

-- Dumped from database version 15.18 (Debian 15.18-1.pgdg13+1)
-- Dumped by pg_dump version 15.18 (Debian 15.18-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: postgres
--

-- *not* creating schema, since initdb creates it


ALTER SCHEMA public OWNER TO postgres;

--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: postgres
--

COMMENT ON SCHEMA public IS '';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: corsair_accounts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.corsair_accounts (
    id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    tenant_id text NOT NULL,
    integration_id text NOT NULL,
    config jsonb DEFAULT '{}'::jsonb NOT NULL,
    dek text
);


ALTER TABLE public.corsair_accounts OWNER TO postgres;

--
-- Name: corsair_credentials; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.corsair_credentials (
    id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    account_id text NOT NULL,
    key text NOT NULL,
    value text NOT NULL
);


ALTER TABLE public.corsair_credentials OWNER TO postgres;

--
-- Name: corsair_entities; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.corsair_entities (
    id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    account_id text NOT NULL,
    entity_id text NOT NULL,
    entity_type text NOT NULL,
    version text NOT NULL,
    data jsonb DEFAULT '{}'::jsonb NOT NULL
);


ALTER TABLE public.corsair_entities OWNER TO postgres;

--
-- Name: corsair_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.corsair_events (
    id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    account_id text NOT NULL,
    event_type text NOT NULL,
    payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    status text
);


ALTER TABLE public.corsair_events OWNER TO postgres;

--
-- Name: corsair_integrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.corsair_integrations (
    id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    config jsonb DEFAULT '{}'::jsonb NOT NULL,
    dek text
);


ALTER TABLE public.corsair_integrations OWNER TO postgres;

--
-- Name: corsair_accounts corsair_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_accounts
    ADD CONSTRAINT corsair_accounts_pkey PRIMARY KEY (id);


--
-- Name: corsair_credentials corsair_credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_credentials
    ADD CONSTRAINT corsair_credentials_pkey PRIMARY KEY (id);


--
-- Name: corsair_entities corsair_entities_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_entities
    ADD CONSTRAINT corsair_entities_pkey PRIMARY KEY (id);


--
-- Name: corsair_events corsair_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_events
    ADD CONSTRAINT corsair_events_pkey PRIMARY KEY (id);


--
-- Name: corsair_integrations corsair_integrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_integrations
    ADD CONSTRAINT corsair_integrations_pkey PRIMARY KEY (id);


--
-- Name: corsair_accounts corsair_accounts_integration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_accounts
    ADD CONSTRAINT corsair_accounts_integration_id_fkey FOREIGN KEY (integration_id) REFERENCES public.corsair_integrations(id);


--
-- Name: corsair_credentials corsair_credentials_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_credentials
    ADD CONSTRAINT corsair_credentials_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.corsair_accounts(id);


--
-- Name: corsair_entities corsair_entities_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_entities
    ADD CONSTRAINT corsair_entities_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.corsair_accounts(id);


--
-- Name: corsair_events corsair_events_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.corsair_events
    ADD CONSTRAINT corsair_events_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.corsair_accounts(id);


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: postgres
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;


--
-- PostgreSQL database dump complete
--

\unrestrict 9KXXOKIx756P7O8qQ9xic1vf0Dxyf5twiNeCaOCZWLYRzUg9ma0sX3fTyJX6AjV

