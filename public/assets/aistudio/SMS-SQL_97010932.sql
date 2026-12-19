-- =============================================================================
-- 01 · Shared domains and helper functions
-- See docs/01-conventions.md §4 (standard columns) and §5 (domains).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Domains
-- ---------------------------------------------------------------------------
CREATE DOMAIN core.code AS varchar(40) CHECK (VALUE ~ '^[A-Za-z0-9_.-]+$');

COMMENT ON DOMAIN core.code IS 'Stable, human-readable key of an admin-configurable lookup table (e.g. gender_code).';

CREATE DOMAIN core.email AS citext CHECK (
    VALUE ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
);

COMMENT ON DOMAIN core.email IS 'Case-insensitive e-mail address with a basic shape check.';

CREATE DOMAIN core.phone AS varchar(20) CHECK (
    VALUE ~ '^\+?[0-9][0-9 ()-]{5,19}$'
);

COMMENT ON DOMAIN core.phone IS 'Phone number, optionally E.164 with a leading +; spaces, hyphens and parentheses allowed.';

CREATE DOMAIN core.amount AS numeric(12, 2) CHECK (VALUE >= 0);

COMMENT ON DOMAIN core.amount IS 'Non-negative money amount in the organization currency (core.organization.currency_code).';

CREATE DOMAIN core.percentage AS numeric(5, 2) CHECK (VALUE BETWEEN 0 AND 100);

COMMENT ON DOMAIN core.percentage IS 'Percentage between 0 and 100 inclusive.';

CREATE DOMAIN core.day_of_week AS smallint CHECK (VALUE BETWEEN 1 AND 7);

COMMENT ON DOMAIN core.day_of_week IS 'ISO day of week: 1 = Monday … 7 = Sunday.';

-- ---------------------------------------------------------------------------
-- Application context
-- The application runs, per transaction:
--     SET LOCAL app.user_id   = '<iam.app_user.app_user_id>';
--     SET LOCAL app.campus_id = '<core.campus.campus_id>';   -- optional
-- ---------------------------------------------------------------------------
CREATE FUNCTION core.fn_current_user_id() RETURNS uuid
    LANGUAGE sql STABLE PARALLEL SAFE
AS $$
    SELECT nullif(current_setting('app.user_id', true), '')::uuid
$$;

COMMENT ON FUNCTION core.fn_current_user_id () IS 'Acting iam.app_user id taken from the session setting app.user_id; NULL for system jobs.';

CREATE FUNCTION core.fn_current_campus_id() RETURNS uuid
    LANGUAGE sql STABLE PARALLEL SAFE
AS $$
    SELECT nullif(current_setting('app.campus_id', true), '')::uuid
$$;

COMMENT ON FUNCTION core.fn_current_campus_id () IS 'Campus context selected by the client (X-Campus-Id header) taken from app.campus_id.';

-- ---------------------------------------------------------------------------
-- Standard-column trigger functions (attached to every table in 95_triggers.sql)
-- ---------------------------------------------------------------------------
CREATE FUNCTION core.tg_set_created_audit() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_user uuid := core.fn_current_user_id();
BEGIN
    IF v_user IS NOT NULL THEN
        NEW.created_by := coalesce(NEW.created_by, v_user);
        IF to_jsonb(NEW) ? 'updated_by' THEN
            NEW := jsonb_populate_record(NEW, jsonb_build_object('updated_by', coalesce(NEW.created_by, v_user)));
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION core.tg_set_created_audit () IS 'BEFORE INSERT: fills created_by (and updated_by when present) from app.user_id.';

CREATE FUNCTION core.tg_set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := now();
    NEW.updated_by := coalesce(core.fn_current_user_id(), NEW.updated_by);
    NEW.created_at := OLD.created_at;   -- creation facts are immutable
    NEW.created_by := OLD.created_by;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION core.tg_set_updated_at () IS 'BEFORE UPDATE: stamps updated_at/updated_by and keeps created_at/created_by immutable.';

-- ---------------------------------------------------------------------------
-- Small utilities used by module DDL and views
-- ---------------------------------------------------------------------------
CREATE FUNCTION core.fn_full_name(p_first text, p_middle text, p_last text) RETURNS text
    LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
    SELECT concat_ws(' ', nullif(btrim(p_first), ''), nullif(btrim(p_middle), ''), nullif(btrim(p_last), ''))
$$;

COMMENT ON FUNCTION core.fn_full_name (text, text, text) IS 'Joins name parts with single spaces, skipping empty parts; used by people.person.full_name.';

CREATE FUNCTION core.fn_age_on(p_birth date, p_on date DEFAULT current_date) RETURNS int
    LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
    SELECT extract(year FROM age(p_on, p_birth))::int
$$;

COMMENT ON FUNCTION core.fn_age_on (date, date) IS 'Completed years between a birth date and a reference date (admission age cut-offs).';

-- =============================================================================
-- 02 · ENUM types — fixed workflow states only (docs/01-conventions.md §6).
-- Anything an administrator may want to change is a lookup table instead.
-- Add values with ALTER TYPE … ADD VALUE; never reorder or remove.
-- =============================================================================

-- core ----------------------------------------------------------------------
CREATE TYPE core.approval_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

CREATE TYPE core.department_kind AS ENUM ('academic', 'administrative', 'support');
-- iam -----------------------------------------------------------------------
CREATE TYPE iam.user_status AS ENUM ('invited', 'active', 'locked', 'disabled');
-- docs ----------------------------------------------------------------------
CREATE TYPE docs.certificate_type AS ENUM ('bonafide', 'transfer', 'character', 'completion', 'merit', 'experience', 'other');
-- hr ------------------------------------------------------------------------
CREATE TYPE hr.staff_category AS ENUM ('teaching', 'non_teaching', 'administrative');

CREATE TYPE hr.employment_type AS ENUM ('permanent', 'contract', 'part_time', 'visiting', 'intern');

CREATE TYPE hr.staff_status AS ENUM ('active', 'on_leave', 'suspended', 'resigned', 'retired', 'terminated');

CREATE TYPE hr.salary_component_kind AS ENUM ('earning', 'deduction');

CREATE TYPE hr.payroll_status AS ENUM ('draft', 'processed', 'approved', 'paid', 'cancelled');
-- academic ------------------------------------------------------------------
CREATE TYPE academic.term_kind AS ENUM ('term', 'semester', 'trimester', 'quarter', 'annual');

CREATE TYPE academic.program_level AS ENUM ('pre_primary', 'primary', 'middle', 'secondary', 'higher_secondary', 'certificate', 'diploma', 'undergraduate', 'postgraduate', 'doctoral');

CREATE TYPE academic.grading_type AS ENUM ('marks', 'letter', 'gpa', 'pass_fail');

CREATE TYPE academic.course_type AS ENUM ('core', 'elective', 'lab', 'activity', 'project');
-- admission -----------------------------------------------------------------
CREATE TYPE admission.inquiry_status AS ENUM ('new', 'contacted', 'visit_scheduled', 'applied', 'converted', 'lost');

CREATE TYPE admission.application_status AS ENUM ('draft', 'submitted', 'under_review', 'assessment_scheduled', 'offered', 'accepted', 'waitlisted', 'rejected', 'withdrawn', 'enrolled');
-- sis -----------------------------------------------------------------------
CREATE TYPE sis.student_status AS ENUM ('active', 'on_leave', 'suspended', 'withdrawn', 'transferred', 'graduated');

CREATE TYPE sis.enrollment_status AS ENUM ('enrolled', 'promoted', 'detained', 'completed', 'transferred', 'withdrawn');

CREATE TYPE sis.registration_status AS ENUM ('registered', 'dropped', 'completed');
-- exam ----------------------------------------------------------------------
CREATE TYPE exam.result_status AS ENUM ('pass', 'fail', 'incomplete', 'withheld');
-- lms -----------------------------------------------------------------------
CREATE TYPE lms.material_type AS ENUM ('document', 'presentation', 'video', 'audio', 'link', 'other');

CREATE TYPE lms.submission_status AS ENUM ('submitted', 'late', 'graded', 'returned', 'resubmit_requested');
-- finance -------------------------------------------------------------------
CREATE TYPE finance.fee_frequency AS ENUM ('one_time', 'monthly', 'quarterly', 'term', 'annual');

CREATE TYPE finance.discount_kind AS ENUM ('percent', 'fixed');

CREATE TYPE finance.invoice_status AS ENUM ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled');

CREATE TYPE finance.payment_method AS ENUM ('cash', 'card', 'bank_transfer', 'online', 'cheque', 'wallet');

CREATE TYPE finance.payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded', 'reversed');

CREATE TYPE finance.payment_purpose AS ENUM ('fees', 'wallet_top_up', 'donation', 'other');
-- library -------------------------------------------------------------------
CREATE TYPE library.copy_status AS ENUM ('available', 'on_loan', 'reserved', 'lost', 'damaged', 'withdrawn');

CREATE TYPE library.reservation_status AS ENUM ('active', 'fulfilled', 'cancelled', 'expired');
-- transport -----------------------------------------------------------------
CREATE TYPE transport.trip_direction AS ENUM ('pickup', 'drop');
-- hostel --------------------------------------------------------------------
CREATE TYPE hostel.gender_policy AS ENUM ('boys', 'girls', 'co_ed');
-- inventory -----------------------------------------------------------------
CREATE TYPE inventory.stock_txn_type AS ENUM ('purchase_receipt', 'issue', 'return', 'adjustment', 'transfer', 'write_off');

CREATE TYPE inventory.po_status AS ENUM ('draft', 'approved', 'ordered', 'partially_received', 'received', 'cancelled');

CREATE TYPE inventory.asset_status AS ENUM ('in_use', 'in_store', 'under_repair', 'retired', 'lost');
-- discipline ----------------------------------------------------------------
CREATE TYPE discipline.incident_status AS ENUM ('open', 'under_review', 'resolved', 'closed');

CREATE TYPE discipline.party_role AS ENUM ('offender', 'victim', 'witness');

CREATE TYPE discipline.action_type AS ENUM ('warning', 'detention', 'suspension', 'expulsion', 'counselling', 'community_service', 'parent_meeting');
-- comms ---------------------------------------------------------------------
CREATE TYPE comms.audience_type AS ENUM ('everyone', 'campus', 'role', 'program', 'grade_level', 'section', 'course_offering', 'person');

CREATE TYPE comms.notification_channel AS ENUM ('in_app', 'email', 'sms', 'push');

CREATE TYPE comms.notification_status AS ENUM ('queued', 'sent', 'delivered', 'failed', 'read');
-- events --------------------------------------------------------------------
CREATE TYPE events.event_type AS ENUM ('academic', 'exam', 'sports', 'cultural', 'ptm', 'holiday', 'meeting', 'alumni', 'admission', 'other');

CREATE TYPE events.rsvp_status AS ENUM ('invited', 'accepted', 'declined', 'tentative', 'attended');
-- alumni --------------------------------------------------------------------
CREATE TYPE alumni.mentorship_status AS ENUM ('requested', 'active', 'completed', 'declined');
-- visitor -------------------------------------------------------------------
CREATE TYPE visitor.guest_type AS ENUM ('visitor', 'guest_lecturer', 'vendor_rep', 'prospective_parent', 'inspector', 'contractor', 'other');

CREATE TYPE visitor.visit_status AS ENUM ('pre_registered', 'checked_in', 'checked_out', 'denied', 'cancelled');

-- =============================================================================
-- 10 · core — organization, campuses, buildings, rooms, departments, vendors,
--             settings
-- Module doc: docs/modules/10-core.md
-- Depends on: 00_extensions_schemas.sql, 01_domains_functions.sql, 02_types.sql.
-- Forward references (deferred, declared in 80_deferred_fks.sql):
--   organization.logo_file_id → docs.file, campus.principal_staff_id → hr.staff,
--   department.head_staff_id  → hr.staff. They are plain uuid columns here.
-- Sensitive columns (vendor bank details) are listed in 97_db_roles_grants.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- organization — singleton institution profile
-- -----------------------------------------------------------------------------
CREATE TABLE core.organization (
    organization_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    is_singleton boolean NOT NULL DEFAULT true,
    name text NOT NULL,
    short_name varchar(30),
    legal_name text,
    registration_no varchar(60),
    tax_id varchar(40),
    email core.email,
    phone core.phone,
    website text,
    address_line1 text,
    address_line2 text,
    city text,
    state_region text,
    postal_code varchar(20),
    country_code char(2) NOT NULL,
    currency_code char(3) NOT NULL,
    timezone text NOT NULL,
    locale varchar(10) NOT NULL DEFAULT 'en-US',
    academic_year_start_month smallint NOT NULL DEFAULT 8,
    logo_file_id uuid,
    motto text,
    founded_year smallint,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_organization_is_singleton UNIQUE (is_singleton),
    CONSTRAINT ck_organization_singleton CHECK (is_singleton),
    CONSTRAINT ck_organization_country_code CHECK (country_code ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_organization_currency_code CHECK (currency_code ~ '^[A-Z]{3}$'),
    CONSTRAINT ck_organization_start_month CHECK (
        academic_year_start_month BETWEEN 1 AND 12
    ),
    CONSTRAINT ck_organization_founded_year CHECK (
        founded_year BETWEEN 1500 AND 2100
    )
);

COMMENT ON TABLE core.organization IS 'The institution running the system (exactly one row): legal identity, contact details, currency, timezone and locale shared by all campuses.';

COMMENT ON COLUMN core.organization.is_singleton IS 'Always true; UNIQUE + CHECK guarantee that only one organization row can exist.';

COMMENT ON COLUMN core.organization.currency_code IS 'ISO 4217 currency of every money amount in the database (fees, payroll, wallets).';

COMMENT ON COLUMN core.organization.timezone IS 'IANA timezone used to interpret dates and bell times (e.g. America/New_York); campuses may override.';

COMMENT ON COLUMN core.organization.academic_year_start_month IS 'Month (1-12) in which a new academic year normally starts; default for academic.academic_year set-up.';

COMMENT ON COLUMN core.organization.logo_file_id IS 'Organization logo (docs.file); FK added in 80_deferred_fks.sql, set by the docs demo seed.';

CREATE INDEX ix_organization_logo_file_id ON core.organization (logo_file_id)
WHERE
    logo_file_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- campus — a physical site of the organization
-- -----------------------------------------------------------------------------
CREATE TABLE core.campus (
    campus_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    organization_id uuid NOT NULL REFERENCES core.organization (organization_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    campus_type varchar(20) NOT NULL,
    address_line1 text,
    address_line2 text,
    city text,
    state_region text,
    postal_code varchar(20),
    country_code char(2),
    phone core.phone,
    email core.email,
    timezone text,
    latitude numeric(9, 6),
    longitude numeric(9, 6),
    established_on date,
    principal_staff_id uuid,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_campus_code UNIQUE (code),
    CONSTRAINT uq_campus_name UNIQUE (name),
    CONSTRAINT ck_campus_campus_type CHECK (
        campus_type IN ('k12', 'higher_ed', 'mixed')
    ),
    CONSTRAINT ck_campus_code CHECK (code ~ '^[A-Z0-9-]+$'),
    CONSTRAINT ck_campus_country_code CHECK (country_code ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_campus_latitude CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT ck_campus_longitude CHECK (
        longitude BETWEEN -180 AND 180
    )
);

COMMENT ON TABLE core.campus IS 'A campus (site) of the organization. Campus is the scope of most operational data and of campus-scoped role grants (iam.user_role.campus_id).';

COMMENT ON COLUMN core.campus.code IS 'Short stable campus code shown in pickers and document numbers (e.g. GW-N).';

COMMENT ON COLUMN core.campus.campus_type IS 'k12 (grades and sections), higher_ed (programs, semesters, credits) or mixed; selects default academic set-up and screens.';

COMMENT ON COLUMN core.campus.timezone IS 'IANA timezone override; NULL = organization timezone.';

COMMENT ON COLUMN core.campus.principal_staff_id IS 'Head of campus (hr.staff); FK added in 80_deferred_fks.sql, set by the hr demo seed.';

COMMENT ON COLUMN core.campus.is_active IS 'False for a closed campus; history stays, new enrollments and grants are blocked by the application.';

CREATE INDEX ix_campus_organization_id ON core.campus (organization_id);

CREATE INDEX ix_campus_principal_staff_id ON core.campus (principal_staff_id)
WHERE
    principal_staff_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- building — a building on a campus
-- -----------------------------------------------------------------------------
CREATE TABLE core.building (
    building_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    floors smallint NOT NULL DEFAULT 1,
    year_built smallint,
    has_lift boolean NOT NULL DEFAULT false,
    is_accessible boolean NOT NULL DEFAULT false,
    is_active boolean NOT NULL DEFAULT true,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_building_campus_code UNIQUE (campus_id, code),
    CONSTRAINT uq_building_building_campus UNIQUE (building_id, campus_id),
    CONSTRAINT ck_building_floors CHECK (floors BETWEEN 1 AND 60),
    CONSTRAINT ck_building_year_built CHECK (
        year_built BETWEEN 1500 AND 2100
    )
);

COMMENT ON TABLE core.building IS 'A building on a campus (teaching block, science block, hostel block); groups rooms for wayfinding and maintenance.';

COMMENT ON COLUMN core.building.floors IS 'Number of floors above ground including the ground floor (rooms use floor_no 0 = ground).';

COMMENT ON COLUMN core.building.is_accessible IS 'Step-free access to the entrance and ground floor (accessibility reporting, exam room planning).';

COMMENT ON CONSTRAINT uq_building_building_campus ON core.building IS 'Target of the composite FK from core.room (building_id, campus_id), which keeps room.campus_id consistent with its building.';

-- -----------------------------------------------------------------------------
-- room_type — lookup: classroom, laboratory, library, clinic, cafeteria …
-- -----------------------------------------------------------------------------
CREATE TABLE core.room_type (
    room_type_code core.code PRIMARY KEY,
    name text NOT NULL,
    is_teaching_space boolean NOT NULL DEFAULT false,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid
);

COMMENT ON TABLE core.room_type IS 'Admin-configurable room categories (docs/01-conventions.md §12 codes: classroom, laboratory, library, clinic, cafeteria …).';

COMMENT ON COLUMN core.room_type.is_teaching_space IS 'True when timetable entries and exam schedules may use rooms of this type.';

-- -----------------------------------------------------------------------------
-- room — a bookable or functional space inside a building
-- -----------------------------------------------------------------------------
CREATE TABLE core.room (
    room_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    building_id uuid NOT NULL,
    campus_id uuid NOT NULL,
    room_type_code core.code NOT NULL REFERENCES core.room_type (room_type_code) ON UPDATE CASCADE,
    code varchar(20) NOT NULL,
    name text NOT NULL,
    floor_no smallint NOT NULL DEFAULT 0,
    capacity smallint,
    area_sqm numeric(7, 2),
    is_bookable boolean NOT NULL DEFAULT true,
    has_projector boolean NOT NULL DEFAULT false,
    is_accessible boolean NOT NULL DEFAULT false,
    is_active boolean NOT NULL DEFAULT true,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT fk_room_building_campus FOREIGN KEY (building_id, campus_id) REFERENCES core.building (building_id, campus_id) ON UPDATE CASCADE,
    CONSTRAINT ck_room_capacity CHECK (capacity BETWEEN 1 AND 5000),
    CONSTRAINT ck_room_area CHECK (area_sqm > 0),
    CONSTRAINT ck_room_floor_no CHECK (floor_no BETWEEN -5 AND 60)
);

COMMENT ON TABLE core.room IS 'A space inside a building: classroom, lab, library, clinic, store, cafeteria. Used by timetable, exams, events, bookings, clinic and canteen. Soft-deleted (deleted_at) when demolished or repurposed.';

COMMENT ON COLUMN core.room.campus_id IS 'Redundant copy of the building campus for campus-scoped queries; kept consistent by the composite FK fk_room_building_campus (§7.8).';

COMMENT ON COLUMN core.room.code IS 'Room code painted on the door and used in timetables (e.g. R-201); unique per campus among live rooms (uix_room_campus_code).';

COMMENT ON COLUMN core.room.floor_no IS 'Floor of the room: 0 = ground floor, negative = basement.';

COMMENT ON COLUMN core.room.capacity IS 'Seating capacity; checked by events.room_booking and exam seating against expected attendance.';

COMMENT ON COLUMN core.room.is_bookable IS 'True when staff may book the room through events.room_booking (clinic, store and staff room are not bookable).';

COMMENT ON COLUMN core.room.deleted_at IS 'Soft delete; deleted rooms keep their history but are hidden from pickers and free their code.';

CREATE INDEX ix_room_building_id_campus_id ON core.room (building_id, campus_id);

CREATE INDEX ix_room_campus_id ON core.room (campus_id)
WHERE
    deleted_at IS NULL;

CREATE INDEX ix_room_room_type_code ON core.room (room_type_code);

CREATE UNIQUE INDEX uix_room_campus_code ON core.room (campus_id, code)
WHERE
    deleted_at IS NULL;

-- -----------------------------------------------------------------------------
-- department — academic, administrative or support unit (tree)
-- -----------------------------------------------------------------------------
CREATE TABLE core.department (
    department_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid REFERENCES core.campus (campus_id),
    parent_department_id uuid REFERENCES core.department (department_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    kind core.department_kind NOT NULL,
    head_staff_id uuid,
    email core.email,
    phone core.phone,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_department_campus_code UNIQUE NULLS NOT DISTINCT (campus_id, code),
    CONSTRAINT ck_department_not_own_parent CHECK (
        parent_department_id <> department_id
    )
);

COMMENT ON TABLE core.department IS 'Organizational unit: academic (Mathematics, Computer Science), administrative (Administration, Accounts) or support (Transport & Facilities, Canteen). Staff, courses and expenses belong to departments.';

COMMENT ON COLUMN core.department.campus_id IS 'Campus of the department; NULL = organization-wide department serving all campuses.';

COMMENT ON COLUMN core.department.parent_department_id IS 'Optional parent unit (faculty → department); cycles are rejected by trg_department_no_cycle.';

COMMENT ON COLUMN core.department.kind IS 'academic, administrative or support (core.department_kind); academic departments own courses and HOD roles.';

COMMENT ON COLUMN core.department.head_staff_id IS 'Head of department (hr.staff); FK added in 80_deferred_fks.sql, set by the hr demo seed.';

COMMENT ON CONSTRAINT uq_department_campus_code ON core.department IS 'Department codes are unique per campus, and unique among org-wide departments (NULLS NOT DISTINCT).';

CREATE INDEX ix_department_campus_id ON core.department (campus_id);

CREATE INDEX ix_department_parent_department_id ON core.department (parent_department_id)
WHERE
    parent_department_id IS NOT NULL;

CREATE INDEX ix_department_head_staff_id ON core.department (head_staff_id)
WHERE
    head_staff_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- vendor — suppliers and service providers
-- -----------------------------------------------------------------------------
CREATE TABLE core.vendor (
    vendor_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    legal_name text,
    service_category varchar(30) NOT NULL,
    tax_id varchar(40),
    contact_name text,
    email core.email,
    phone core.phone,
    website text,
    address_line1 text,
    address_line2 text,
    city text,
    state_region text,
    postal_code varchar(20),
    country_code char(2),
    payment_terms_days smallint NOT NULL DEFAULT 30,
    bank_account_name text,
    bank_account_no varchar(40),
    bank_routing_code varchar(20),
    rating smallint,
    is_active boolean NOT NULL DEFAULT true,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT ck_vendor_service_category CHECK (
        service_category IN (
            'stationery',
            'it_equipment',
            'vehicle_service',
            'catering',
            'books',
            'furniture',
            'maintenance',
            'uniforms',
            'medical_supplies',
            'cleaning',
            'security',
            'other'
        )
    ),
    CONSTRAINT ck_vendor_payment_terms CHECK (
        payment_terms_days BETWEEN 0 AND 180
    ),
    CONSTRAINT ck_vendor_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT ck_vendor_country_code CHECK (country_code ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_vendor_bank_details CHECK (
        bank_account_no IS NULL
        OR bank_account_name IS NOT NULL
    )
);

COMMENT ON TABLE core.vendor IS 'Supplier or service provider shared by finance (expenses), inventory (purchase orders, maintenance), transport (vehicle service) and canteen (catering). Soft-deleted.';

COMMENT ON COLUMN core.vendor.code IS 'Short vendor code used on purchase orders; unique among live vendors (uix_vendor_code).';

COMMENT ON COLUMN core.vendor.service_category IS 'Main category of goods or services; filters vendor pickers per module (catering for canteen, vehicle_service for transport …).';

COMMENT ON COLUMN core.vendor.payment_terms_days IS 'Default credit period in days; finance computes expense due dates from it.';

COMMENT ON COLUMN core.vendor.bank_account_no IS 'Vendor bank account for payouts. SENSITIVE (97_db_roles_grants.sql).';

COMMENT ON COLUMN core.vendor.bank_routing_code IS 'Bank routing, sort or IFSC code. SENSITIVE.';

COMMENT ON COLUMN core.vendor.rating IS 'Internal performance rating 1 (poor) to 5 (excellent) from the last vendor review.';

CREATE UNIQUE INDEX uix_vendor_code ON core.vendor (code)
WHERE
    deleted_at IS NULL;

CREATE INDEX ix_vendor_service_category ON core.vendor (service_category)
WHERE
    deleted_at IS NULL;

-- -----------------------------------------------------------------------------
-- setting — key/value configuration, org-wide or per campus
-- -----------------------------------------------------------------------------
CREATE TABLE core.setting (
    setting_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid REFERENCES core.campus (campus_id),
    module varchar(20) NOT NULL,
    setting_key varchar(80) NOT NULL,
    value jsonb NOT NULL,
    value_type varchar(10) NOT NULL,
    description text,
    is_editable boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_setting_campus_module_key UNIQUE NULLS NOT DISTINCT (
        campus_id,
        module,
        setting_key
    ),
    CONSTRAINT ck_setting_module CHECK (module ~ '^[a-z_]+$'),
    CONSTRAINT ck_setting_key CHECK (setting_key ~ '^[a-z0-9_.]+$'),
    CONSTRAINT ck_setting_value_type CHECK (
        value_type IN (
            'string',
            'number',
            'boolean',
            'json',
            'date'
        )
    ),
    CONSTRAINT ck_setting_value_matches_type CHECK (
        (
            value_type = 'string'
            AND jsonb_typeof(value) = 'string'
        )
        OR (
            value_type = 'number'
            AND jsonb_typeof(value) = 'number'
        )
        OR (
            value_type = 'boolean'
            AND jsonb_typeof(value) = 'boolean'
        )
        OR (
            value_type = 'date'
            AND jsonb_typeof(value) = 'string'
        )
        OR (
            value_type = 'json'
            AND jsonb_typeof(value) IN ('object', 'array')
        )
    )
);

COMMENT ON TABLE core.setting IS 'Configuration key/value pairs per module. A campus row overrides the org-wide row (campus_id NULL) with the same module and key; resolve with core.fn_setting().';

COMMENT ON COLUMN core.setting.campus_id IS 'Campus the value applies to; NULL = organization-wide default.';

COMMENT ON COLUMN core.setting.module IS 'Owning module (schema name, e.g. attendance, finance, canteen).';

COMMENT ON COLUMN core.setting.value IS 'Value as JSON; its JSON type must match value_type (ck_setting_value_matches_type).';

COMMENT ON COLUMN core.setting.value_type IS 'string, number, boolean, date (ISO string) or json (object or array); drives the editor on the settings screen.';

COMMENT ON COLUMN core.setting.is_editable IS 'False for system-managed keys that the settings screen shows read-only.';

CREATE INDEX ix_setting_campus_id ON core.setting (campus_id)
WHERE
    campus_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Business rules
-- -----------------------------------------------------------------------------
CREATE FUNCTION core.tg_department_no_cycle() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_cursor uuid := NEW.parent_department_id;
    v_depth  int  := 0;
BEGIN
    WHILE v_cursor IS NOT NULL LOOP
        IF v_cursor = NEW.department_id THEN
            RAISE EXCEPTION 'department % would become its own ancestor', NEW.code
                USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_department_no_cycle';
        END IF;
        v_depth := v_depth + 1;
        IF v_depth > 20 THEN
            RAISE EXCEPTION 'department tree deeper than 20 levels at %', NEW.code
                USING ERRCODE = 'check_violation';
        END IF;
        SELECT d.parent_department_id INTO v_cursor
          FROM core.department d
         WHERE d.department_id = v_cursor;
    END LOOP;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION core.tg_department_no_cycle () IS 'BEFORE INSERT/UPDATE on department: rejects a parent_department_id that would create a cycle in the department tree.';

CREATE TRIGGER trg_department_no_cycle
    BEFORE INSERT OR UPDATE OF parent_department_id ON core.department
    FOR EACH ROW WHEN (NEW.parent_department_id IS NOT NULL)
    EXECUTE FUNCTION core.tg_department_no_cycle();

CREATE FUNCTION core.fn_setting(p_module text, p_key text, p_campus_id uuid DEFAULT NULL) RETURNS jsonb
    LANGUAGE sql STABLE
AS $$
    SELECT s.value
      FROM core.setting s
     WHERE s.module = p_module
       AND s.setting_key = p_key
       AND (s.campus_id = p_campus_id OR s.campus_id IS NULL)
     ORDER BY s.campus_id IS NULL
     LIMIT 1
$$;

COMMENT ON FUNCTION core.fn_setting (text, text, uuid) IS 'Effective value of a setting: the campus row when one exists, otherwise the org-wide default; NULL when the key is unknown.';

-- =============================================================================
-- 11 · people — persons, addresses, contacts, emergency contacts, guardians
-- Module doc: docs/modules/11-people.md
-- Depends on: core (domains, fn_full_name).
-- Forward reference (deferred, 80_deferred_fks.sql): person.photo_file_id → docs.file.
-- Every human in the system is exactly one people.person; personas are subtype
-- records (hr.staff, sis.student, people.guardian, alumni.alumnus, visitor.guest),
-- so one person can hold several roles (teacher Priya Raman is also a guardian).
-- Sensitive columns (national_id, passport_no, date_of_birth) are listed in
-- 97_db_roles_grants.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- gender — lookup
-- -----------------------------------------------------------------------------
CREATE TABLE people.gender (
    gender_code core.code PRIMARY KEY,
    name text NOT NULL,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid
);

COMMENT ON TABLE people.gender IS 'Admin-configurable gender values (§12 codes: male, female, non_binary, undisclosed).';

-- -----------------------------------------------------------------------------
-- relationship_type — lookup: father, mother, legal_guardian …
-- -----------------------------------------------------------------------------
CREATE TABLE people.relationship_type (
    relationship_type_code core.code PRIMARY KEY,
    name text NOT NULL,
    is_guardian_eligible boolean NOT NULL DEFAULT true,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid
);

COMMENT ON TABLE people.relationship_type IS 'How two persons are related (§12 codes: father, mother, legal_guardian, grandparent, sibling, spouse, uncle_aunt, other); used by emergency contacts and sis.student_guardian.';

COMMENT ON COLUMN people.relationship_type.is_guardian_eligible IS 'True when a person with this relationship may be linked as a student guardian (sibling and spouse are emergency-contact only by default).';

-- -----------------------------------------------------------------------------
-- person — every human known to the system
-- -----------------------------------------------------------------------------
CREATE TABLE people.person (
    person_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    honorific varchar(10),
    first_name text NOT NULL,
    middle_name text,
    last_name text NOT NULL,
    full_name text GENERATED ALWAYS AS (
        core.fn_full_name (
            first_name,
            middle_name,
            last_name
        )
    ) STORED,
    preferred_name text,
    date_of_birth date,
    gender_code core.code REFERENCES people.gender (gender_code) ON UPDATE CASCADE,
    nationality char(2),
    national_id varchar(40),
    passport_no varchar(30),
    primary_email core.email,
    primary_phone core.phone,
    first_language varchar(40),
    photo_file_id uuid,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT ck_person_first_name CHECK (btrim(first_name) <> ''),
    CONSTRAINT ck_person_last_name CHECK (btrim(last_name) <> ''),
    CONSTRAINT ck_person_honorific CHECK (
        honorific IN (
            'Mr.',
            'Mrs.',
            'Ms.',
            'Mx.',
            'Dr.',
            'Prof.',
            'Rev.'
        )
    ),
    CONSTRAINT ck_person_date_of_birth CHECK (
        date_of_birth BETWEEN DATE '1900-01-01' AND DATE  '2100-01-01'
    ),
    CONSTRAINT ck_person_nationality CHECK (nationality ~ '^[A-Z]{2}$')
);

COMMENT ON TABLE people.person IS 'Every human known to the system: staff, students, guardians, alumni, guests and partner contacts. Persona tables reference it 1:1. Soft-deleted (deleted_at); never hard-deleted because ledgers and logs point at it.';

COMMENT ON COLUMN people.person.honorific IS 'Title shown before the name (Dr., Prof., Mrs. …); not part of full_name or the login username.';

COMMENT ON COLUMN people.person.full_name IS 'Generated: first, middle and last name joined with single spaces (core.fn_full_name), without honorific. Never written by the application.';

COMMENT ON COLUMN people.person.preferred_name IS 'Name the person prefers to be called; shown on rosters and badges when set.';

COMMENT ON COLUMN people.person.date_of_birth IS 'Birth date; drives admission age cut-offs (core.fn_age_on) and duplicate detection. SENSITIVE for minors.';

COMMENT ON COLUMN people.person.nationality IS 'ISO 3166-1 alpha-2 country of citizenship.';

COMMENT ON COLUMN people.person.national_id IS 'Government identity number (SSN, Aadhaar, NI number …); unique among live persons (uix_person_national_id). SENSITIVE.';

COMMENT ON COLUMN people.person.passport_no IS 'Passport number for international students and staff. SENSITIVE.';

COMMENT ON COLUMN people.person.primary_email IS 'Personal e-mail for correspondence; the login e-mail lives in iam.app_user.email. Further addresses go to person_contact.';

COMMENT ON COLUMN people.person.photo_file_id IS 'Profile photo (docs.file); FK added in 80_deferred_fks.sql, set by the docs demo seed.';

COMMENT ON COLUMN people.person.deleted_at IS 'Soft delete (merge of a duplicate, data-protection erasure request); deleted persons are hidden from search.';

CREATE INDEX ix_person_gender_code ON people.person (gender_code);

CREATE INDEX ix_person_photo_file_id ON people.person (photo_file_id)
WHERE
    photo_file_id IS NOT NULL;

CREATE INDEX ix_person_name_dob ON people.person (
    lower(last_name),
    lower(first_name),
    date_of_birth
)
WHERE
    deleted_at IS NULL;

CREATE INDEX ix_person_full_name ON people.person (lower(full_name))
WHERE
    deleted_at IS NULL;

CREATE UNIQUE INDEX uix_person_national_id ON people.person (national_id)
WHERE
    national_id IS NOT NULL
    AND deleted_at IS NULL;

CREATE INDEX ix_person_primary_email ON people.person (primary_email)
WHERE
    primary_email IS NOT NULL;

-- -----------------------------------------------------------------------------
-- person_address — postal addresses of a person
-- -----------------------------------------------------------------------------
CREATE TABLE people.person_address (
    person_address_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id) ON DELETE CASCADE,
    address_type varchar(12) NOT NULL DEFAULT 'home',
    address_line1 text NOT NULL,
    address_line2 text,
    city text NOT NULL,
    state_region text,
    postal_code varchar(20),
    country_code char(2) NOT NULL,
    is_primary boolean NOT NULL DEFAULT false,
    valid_from date,
    valid_to date,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_person_address_type CHECK (
        address_type IN (
            'home',
            'mailing',
            'permanent',
            'work',
            'temporary',
            'other'
        )
    ),
    CONSTRAINT ck_person_address_country_code CHECK (country_code ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_person_address_validity CHECK (valid_to >= valid_from),
    CONSTRAINT ck_person_address_primary_current CHECK (
        NOT is_primary
        OR valid_to IS NULL
    )
);

COMMENT ON TABLE people.person_address IS 'Postal addresses of a person with type and validity; history is kept by closing valid_to instead of overwriting.';

COMMENT ON COLUMN people.person_address.address_type IS 'home, mailing, permanent, work, temporary or other; transport uses the primary home address to suggest a bus stop.';

COMMENT ON COLUMN people.person_address.is_primary IS 'The current main address; at most one per person (uix_person_address_primary) and it must be open-ended.';

COMMENT ON COLUMN people.person_address.valid_to IS 'Last day the address was valid; NULL = current.';

CREATE INDEX ix_person_address_person_id ON people.person_address (person_id);

CREATE UNIQUE INDEX uix_person_address_primary ON people.person_address (person_id)
WHERE
    is_primary;

-- -----------------------------------------------------------------------------
-- person_contact — e-mail addresses, phone numbers, messaging handles
-- -----------------------------------------------------------------------------
CREATE TABLE people.person_contact (
    person_contact_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id) ON DELETE CASCADE,
    contact_type varchar(12) NOT NULL,
    contact_value text NOT NULL,
    is_primary boolean NOT NULL DEFAULT false,
    is_verified boolean NOT NULL DEFAULT false,
    verified_at timestamptz,
    is_opted_in boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_person_contact_person_type_value UNIQUE (
        person_id,
        contact_type,
        contact_value
    ),
    CONSTRAINT ck_person_contact_type CHECK (
        contact_type IN (
            'email',
            'mobile',
            'landline',
            'whatsapp',
            'other'
        )
    ),
    CONSTRAINT ck_person_contact_verified CHECK (
        is_verified = (verified_at IS NOT NULL)
    ),
    CONSTRAINT ck_person_contact_email_shape CHECK (
        contact_type <> 'email'
        OR contact_value ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    ),
    CONSTRAINT ck_person_contact_phone_shape CHECK (
        contact_type NOT IN (
            'mobile',
            'landline',
            'whatsapp'
        )
        OR contact_value ~ '^\+?[0-9][0-9 ()-]{5,19}$'
    )
);

COMMENT ON TABLE people.person_contact IS 'Contact channels of a person (e-mail, mobile, landline, WhatsApp) with verification and messaging consent; feeds comms notification delivery.';

COMMENT ON COLUMN people.person_contact.contact_type IS 'email, mobile, landline, whatsapp or other; the value shape is checked per type.';

COMMENT ON COLUMN people.person_contact.is_primary IS 'Preferred channel of its type; at most one per person and type (uix_person_contact_primary).';

COMMENT ON COLUMN people.person_contact.is_verified IS 'True after an OTP or link confirmation; set together with verified_at (ck_person_contact_verified).';

COMMENT ON COLUMN people.person_contact.is_opted_in IS 'Consent to receive non-urgent notifications on this channel; emergency alerts ignore it.';

CREATE INDEX ix_person_contact_person_id ON people.person_contact (person_id);

CREATE UNIQUE INDEX uix_person_contact_primary ON people.person_contact (person_id, contact_type)
WHERE
    is_primary;

CREATE INDEX ix_person_contact_value ON people.person_contact (lower(contact_value));

-- -----------------------------------------------------------------------------
-- emergency_contact — whom to call when something happens to a person
-- -----------------------------------------------------------------------------
CREATE TABLE people.emergency_contact (
    emergency_contact_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id) ON DELETE CASCADE,
    contact_person_id uuid REFERENCES people.person (person_id),
    contact_name text,
    relationship_type_code core.code NOT NULL REFERENCES people.relationship_type (relationship_type_code) ON UPDATE CASCADE,
    phone core.phone NOT NULL,
    alt_phone core.phone,
    email core.email,
    priority smallint NOT NULL DEFAULT 1,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_emergency_contact_person_priority UNIQUE (person_id, priority),
    CONSTRAINT ck_emergency_contact_who CHECK (
        num_nonnulls (
            contact_person_id,
            contact_name
        ) >= 1
    ),
    CONSTRAINT ck_emergency_contact_not_self CHECK (
        contact_person_id <> person_id
    ),
    CONSTRAINT ck_emergency_contact_priority CHECK (priority BETWEEN 1 AND 9)
);

COMMENT ON TABLE people.emergency_contact IS 'Ordered list of people to call in an emergency (clinic, transport, security). A contact may be a known person or just a name and phone.';

COMMENT ON COLUMN people.emergency_contact.contact_person_id IS 'The contact when they are a person in the system (e.g. a registered guardian); optional.';

COMMENT ON COLUMN people.emergency_contact.contact_name IS 'Contact name when not a registered person; at least one of contact_person_id and contact_name is required.';

COMMENT ON COLUMN people.emergency_contact.phone IS 'Number to call; kept here even for registered persons so the call list works offline.';

COMMENT ON COLUMN people.emergency_contact.priority IS 'Call order: 1 = call first. Unique per person.';

CREATE INDEX ix_emergency_contact_contact_person_id ON people.emergency_contact (contact_person_id)
WHERE
    contact_person_id IS NOT NULL;

CREATE INDEX ix_emergency_contact_relationship_type_code ON people.emergency_contact (relationship_type_code);

-- -----------------------------------------------------------------------------
-- guardian — parent or guardian role of a person (1:1)
-- -----------------------------------------------------------------------------
CREATE TABLE people.guardian (
    guardian_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    occupation text,
    employer text,
    education_level varchar(20),
    annual_income_band varchar(20),
    work_phone core.phone,
    work_email core.email,
    preferred_contact_channel varchar(10) NOT NULL DEFAULT 'email',
    preferred_language varchar(40),
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT uq_guardian_person_id UNIQUE (person_id),
    CONSTRAINT ck_guardian_education_level CHECK (
        education_level IN (
            'none',
            'primary',
            'secondary',
            'diploma',
            'bachelor',
            'master',
            'doctorate',
            'other'
        )
    ),
    CONSTRAINT ck_guardian_income_band CHECK (
        annual_income_band IN (
            'undisclosed',
            'below_25k',
            '25k_50k',
            '50k_100k',
            '100k_200k',
            'above_200k'
        )
    ),
    CONSTRAINT ck_guardian_preferred_channel CHECK (
        preferred_contact_channel IN (
            'email',
            'sms',
            'phone',
            'in_app',
            'whatsapp'
        )
    )
);

COMMENT ON TABLE people.guardian IS 'Parent or guardian role of a person (1:1 with people.person). Children are linked in sis.student_guardian with relationship, custody and pickup rights. Soft-deleted.';

COMMENT ON COLUMN people.guardian.education_level IS 'Highest education level; optional, used for scholarship and demographic reporting.';

COMMENT ON COLUMN people.guardian.annual_income_band IS 'Self-declared household income band for concession eligibility (finance); undisclosed when not given. SENSITIVE.';

COMMENT ON COLUMN people.guardian.preferred_contact_channel IS 'Channel the school should use first: email, sms, phone, in_app or whatsapp.';

COMMENT ON COLUMN people.guardian.preferred_language IS 'Language for letters and notices (e.g. English, Spanish, Japanese).';

-- -----------------------------------------------------------------------------
-- Duplicate-person check (used by admission, sis and visitor intake screens)
-- -----------------------------------------------------------------------------
CREATE FUNCTION people.fn_find_duplicate_persons(
    p_first_name text, p_last_name text, p_date_of_birth date DEFAULT NULL,
    p_email text DEFAULT NULL, p_national_id text DEFAULT NULL)
    RETURNS TABLE (person_id uuid, full_name text, date_of_birth date, primary_email text, match_reason text)
    LANGUAGE sql STABLE
AS $$
    SELECT p.person_id, p.full_name, p.date_of_birth, p.primary_email::text,
           CASE
               WHEN p_national_id IS NOT NULL AND p.national_id = p_national_id THEN 'national_id'
               WHEN p_email IS NOT NULL AND lower(p.primary_email::text) = lower(p_email) THEN 'email'
               ELSE 'name_and_birth_date'
           END
      FROM people.person p
     WHERE p.deleted_at IS NULL
       AND ((p_national_id IS NOT NULL AND p.national_id = p_national_id)
         OR (p_email IS NOT NULL AND lower(p.primary_email::text) = lower(p_email))
         OR (lower(p.last_name) = lower(p_last_name)
             AND lower(p.first_name) = lower(p_first_name)
             AND (p_date_of_birth IS NULL OR p.date_of_birth = p_date_of_birth)))
$$;

COMMENT ON FUNCTION people.fn_find_duplicate_persons (text, text, date, text, text) IS 'Possible existing persons for a new registration: same national id, same e-mail, or same first and last name (and birth date when given). Intake screens call it before INSERT INTO people.person.';

CREATE FUNCTION people.tg_person_address_primary() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    -- A new primary address demotes the previous one instead of failing on uix_person_address_primary.
    UPDATE people.person_address
       SET is_primary = false
     WHERE person_id = NEW.person_id
       AND person_address_id <> NEW.person_address_id
       AND is_primary;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION people.tg_person_address_primary () IS 'BEFORE INSERT/UPDATE on person_address: when a row becomes primary, the previous primary address of the person is demoted.';

CREATE TRIGGER trg_person_address_primary
    BEFORE INSERT OR UPDATE OF is_primary ON people.person_address
    FOR EACH ROW WHEN (NEW.is_primary)
    EXECUTE FUNCTION people.tg_person_address_primary();

CREATE FUNCTION people.tg_person_contact_primary() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    -- A new primary contact of a type demotes the previous one instead of failing on uix_person_contact_primary.
    UPDATE people.person_contact
       SET is_primary = false
     WHERE person_id = NEW.person_id
       AND contact_type = NEW.contact_type
       AND person_contact_id <> NEW.person_contact_id
       AND is_primary;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION people.tg_person_contact_primary () IS 'BEFORE INSERT/UPDATE on person_contact: when a row becomes primary, the previous primary contact of the same person and contact type is demoted.';

CREATE TRIGGER trg_person_contact_primary
    BEFORE INSERT OR UPDATE OF is_primary, contact_type ON people.person_contact
    FOR EACH ROW WHEN (NEW.is_primary)
    EXECUTE FUNCTION people.tg_person_contact_primary();

-- =============================================================================
-- 12 · iam — login accounts, roles, permissions, campus-scoped grants,
--            sessions, login attempts, password resets
-- Module doc: docs/modules/12-iam.md
-- Depends on: core (campus), people (person), 02_types.sql (iam.user_status).
-- Authorization model: a user holds roles through iam.user_role, each grant
-- scoped to one campus or org-wide (campus_id NULL); a role carries
-- permissions (iam.role_permission). Secrets (password_hash, token_hash) are
-- SENSITIVE and revoked from the reporting role in 97_db_roles_grants.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- app_user — login account of a person (1:1)
-- -----------------------------------------------------------------------------
CREATE TABLE iam.app_user (
    app_user_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    username varchar(60) NOT NULL,
    email core.email NOT NULL,
    password_hash text,
    status iam.user_status NOT NULL DEFAULT 'invited',
    default_campus_id uuid REFERENCES core.campus (campus_id),
    last_login_at timestamptz,
    failed_login_count smallint NOT NULL DEFAULT 0,
    locked_until timestamptz,
    password_changed_at timestamptz,
    must_change_password boolean NOT NULL DEFAULT false,
    is_mfa_enabled boolean NOT NULL DEFAULT false,
    locale varchar(10) NOT NULL DEFAULT 'en-US',
    invited_at timestamptz,
    activated_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT uq_app_user_person_id UNIQUE (person_id),
    CONSTRAINT ck_app_user_username CHECK (
        username ~ '^[a-z0-9][a-z0-9._-]{2,59}$'
    ),
    CONSTRAINT ck_app_user_failed_login_count CHECK (
        failed_login_count BETWEEN 0 AND 100
    ),
    CONSTRAINT ck_app_user_active_has_password CHECK (
        status <> 'active'
        OR password_hash IS NOT NULL
    ),
    CONSTRAINT ck_app_user_locked CHECK (
        status <> 'locked'
        OR locked_until IS NOT NULL
    ),
    CONSTRAINT ck_app_user_activated CHECK (activated_at >= invited_at)
);

COMMENT ON TABLE iam.app_user IS 'Login account of a person (at most one per person). Username and login e-mail are unique among live accounts. Soft-deleted (deleted_at) so audit and actor columns keep resolving.';

COMMENT ON COLUMN iam.app_user.username IS 'Lower-case login name, by convention first.last without titles or apostrophes (priya.raman, kevin.obrien).';

COMMENT ON COLUMN iam.app_user.email IS 'Login and password-reset e-mail; staff use @greenwood.edu, students @student.greenwood.edu.';

COMMENT ON COLUMN iam.app_user.password_hash IS 'bcrypt hash of the password (crypt(p, gen_salt(''bf'')) in production). NULL while invited. Demo rows hold an obvious placeholder; the WireMock demo password is Greenwood#2026. SENSITIVE.';

COMMENT ON COLUMN iam.app_user.status IS 'invited (no password yet), active, locked (too many failed logins or locked by an admin, until locked_until) or disabled (left the organization).';

COMMENT ON COLUMN iam.app_user.default_campus_id IS 'Campus selected after login; must be a campus the user holds a grant on (or any campus for org-wide roles).';

COMMENT ON COLUMN iam.app_user.failed_login_count IS 'Consecutive failed logins since the last success; maintained by trg_login_attempt_track. Five failures lock the account for 15 minutes.';

COMMENT ON COLUMN iam.app_user.locked_until IS 'End of the current lockout; an administrator may unlock earlier (POST /app-users/{id}/unlock). Required while status = locked.';

COMMENT ON COLUMN iam.app_user.must_change_password IS 'True after an admin password reset; the next login forces a password change.';

COMMENT ON COLUMN iam.app_user.is_mfa_enabled IS 'True when the user has enrolled a second factor; required for holders of the roles in core.setting iam.mfa_required_roles (super_admin, org_admin, accountant, hr_manager).';

COMMENT ON COLUMN iam.app_user.invited_at IS 'When the invitation e-mail was sent.';

COMMENT ON COLUMN iam.app_user.activated_at IS 'When the user first set a password and became active.';

CREATE UNIQUE INDEX uix_app_user_username ON iam.app_user (username)
WHERE
    deleted_at IS NULL;

CREATE UNIQUE INDEX uix_app_user_email ON iam.app_user (email)
WHERE
    deleted_at IS NULL;

CREATE INDEX ix_app_user_default_campus_id ON iam.app_user (default_campus_id)
WHERE
    default_campus_id IS NOT NULL;

CREATE INDEX ix_app_user_status ON iam.app_user (status)
WHERE
    status <> 'active';

-- -----------------------------------------------------------------------------
-- role — lookup: the §12 role list
-- -----------------------------------------------------------------------------
CREATE TABLE iam.role (
    role_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    persona varchar(20) NOT NULL,
    portal varchar(30) NOT NULL,
    is_org_wide boolean NOT NULL DEFAULT false,
    is_system boolean NOT NULL DEFAULT true,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_role_persona CHECK (
        persona IN (
            'administrator',
            'teacher',
            'non_teaching',
            'student',
            'guardian',
            'alumnus',
            'guest',
            'partner'
        )
    ),
    CONSTRAINT ck_role_portal CHECK (portal ~ '^[a-z-]+$')
);

COMMENT ON TABLE iam.role IS 'Roles a user can be granted (docs/01-conventions.md §12). Permissions attach through iam.role_permission; grants through iam.user_role.';

COMMENT ON COLUMN iam.role.persona IS 'Persona group of the role (docs/02-personas-and-access.md): administrator, teacher, non_teaching, student, guardian, alumnus, guest or partner.';

COMMENT ON COLUMN iam.role.portal IS 'Wireframe portal or desk the role lands on after login (wireframes/portals/<portal>.html; tools/gen_auth_stubs.py ROLE_PORTALS).';

COMMENT ON COLUMN iam.role.is_org_wide IS 'True when grants of this role are organization-wide (user_role.campus_id must be NULL); false = every grant names a campus. Enforced by trg_user_role_scope.';

COMMENT ON COLUMN iam.role.is_system IS 'True for roles the code relies on; they cannot be renamed or deactivated from the admin screen.';

-- -----------------------------------------------------------------------------
-- permission — lookup: module.resource.action
-- -----------------------------------------------------------------------------
CREATE TABLE iam.permission (
    permission_code core.code PRIMARY KEY,
    module varchar(20) NOT NULL,
    resource varchar(40) NOT NULL,
    action varchar(10) NOT NULL,
    name text NOT NULL,
    description text,
    is_sensitive boolean NOT NULL DEFAULT false,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_permission_action CHECK (
        action IN (
            'read',
            'create',
            'update',
            'delete',
            'approve',
            'export',
            'manage',
            'self'
        )
    ),
    CONSTRAINT ck_permission_code_parts CHECK (
        permission_code::text = module || '.' || resource || '.' || action
    )
);

COMMENT ON TABLE iam.permission IS 'Fine-grained permission per module, resource and action (e.g. sis.student.read, finance.payment.create). The API checks permissions, never role names.';

COMMENT ON COLUMN iam.permission.module IS 'Schema name of the owning module (core, sis, finance …).';

COMMENT ON COLUMN iam.permission.action IS 'read, create, update, delete, approve, export, manage (all of them) or self (own records only, e.g. a student reading own marks).';

COMMENT ON COLUMN iam.permission.is_sensitive IS 'True when the permission exposes SENSITIVE columns (medical, salary, bank, national id); granting it is audited and needs principal approval.';

CREATE INDEX ix_permission_module ON iam.permission (module);

-- -----------------------------------------------------------------------------
-- role_permission — pure junction role × permission
-- -----------------------------------------------------------------------------
CREATE TABLE iam.role_permission (
    role_code core.code NOT NULL REFERENCES iam.role (role_code) ON UPDATE CASCADE ON DELETE CASCADE,
    permission_code core.code NOT NULL REFERENCES iam.permission (permission_code) ON UPDATE CASCADE ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    PRIMARY KEY (role_code, permission_code)
);

COMMENT ON TABLE iam.role_permission IS 'Permissions carried by a role (pure junction). Effective permissions of a user = union over active grants in iam.user_role, scoped to the grant campus.';

CREATE INDEX ix_role_permission_permission_code ON iam.role_permission (permission_code);

-- -----------------------------------------------------------------------------
-- user_role — campus-scoped role grant
-- -----------------------------------------------------------------------------
CREATE TABLE iam.user_role (
    user_role_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    app_user_id uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    role_code core.code NOT NULL REFERENCES iam.role (role_code) ON UPDATE CASCADE,
    campus_id uuid REFERENCES core.campus (campus_id),
    valid_from date NOT NULL DEFAULT current_date,
    valid_to date,
    granted_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    granted_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz,
    revoked_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    revoke_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_user_role_validity CHECK (valid_to >= valid_from),
    CONSTRAINT ck_user_role_revoked CHECK (
        revoked_at IS NULL
        OR revoked_at >= granted_at
    ),
    CONSTRAINT ck_user_role_revoke_reason CHECK (
        revoked_at IS NOT NULL
        OR (
            revoked_by_user_id IS NULL
            AND revoke_reason IS NULL
        )
    ),
    CONSTRAINT ck_user_role_not_self_granted CHECK (
        granted_by_user_id <> app_user_id
    )
);

COMMENT ON TABLE iam.user_role IS 'Grant of a role to a user, on one campus or org-wide (campus_id NULL), for a validity window. Revoking keeps the row (revoked_at) so access history stays auditable.';

COMMENT ON COLUMN iam.user_role.campus_id IS 'Campus the grant applies to; NULL = organization-wide. Must be NULL exactly for roles with iam.role.is_org_wide (trg_user_role_scope).';

COMMENT ON COLUMN iam.user_role.valid_from IS 'First day the grant is effective (e.g. start of an acting-principal assignment).';

COMMENT ON COLUMN iam.user_role.valid_to IS 'Last day the grant is effective; NULL = open-ended.';

COMMENT ON COLUMN iam.user_role.granted_by_user_id IS 'Administrator who granted the role; nobody may grant a role to themselves (ck_user_role_not_self_granted).';

COMMENT ON COLUMN iam.user_role.revoked_at IS 'When the grant was revoked; a revoked grant is inactive regardless of valid_to.';

COMMENT ON COLUMN iam.user_role.revoke_reason IS 'Why the grant was revoked (role change, left the organization, security incident).';

CREATE INDEX ix_user_role_app_user_id ON iam.user_role (app_user_id);

CREATE INDEX ix_user_role_role_code ON iam.user_role (role_code);

CREATE INDEX ix_user_role_campus_id ON iam.user_role (campus_id)
WHERE
    campus_id IS NOT NULL;

CREATE INDEX ix_user_role_granted_by_user_id ON iam.user_role (granted_by_user_id)
WHERE
    granted_by_user_id IS NOT NULL;

CREATE INDEX ix_user_role_revoked_by_user_id ON iam.user_role (revoked_by_user_id)
WHERE
    revoked_by_user_id IS NOT NULL;

CREATE UNIQUE INDEX uix_user_role_active ON iam.user_role (
    app_user_id,
    role_code,
    campus_id
) NULLS NOT DISTINCT
WHERE
    revoked_at IS NULL;

-- -----------------------------------------------------------------------------
-- user_session — signed-in session (refresh token)
-- -----------------------------------------------------------------------------
CREATE TABLE iam.user_session (
    user_session_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    app_user_id uuid NOT NULL REFERENCES iam.app_user (app_user_id) ON DELETE CASCADE,
    token_hash text NOT NULL,
    campus_id uuid REFERENCES core.campus (campus_id),
    client_type varchar(10) NOT NULL DEFAULT 'web',
    ip_address inet,
    user_agent text,
    started_at timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    ended_at timestamptz,
    end_reason varchar(20),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_user_session_token_hash UNIQUE (token_hash),
    CONSTRAINT ck_user_session_client_type CHECK (
        client_type IN ('web', 'mobile', 'api')
    ),
    CONSTRAINT ck_user_session_expiry CHECK (expires_at > started_at),
    CONSTRAINT ck_user_session_last_seen CHECK (last_seen_at >= started_at),
    CONSTRAINT ck_user_session_end_reason CHECK (
        end_reason IN (
            'logout',
            'expired',
            'revoked',
            'password_changed',
            'locked'
        )
    ),
    CONSTRAINT ck_user_session_ended CHECK (
        (ended_at IS NULL) = (end_reason IS NULL)
    )
);

COMMENT ON TABLE iam.user_session IS 'A signed-in session of a user (refresh token). Open while ended_at is NULL and expires_at is in the future; password change, lockout and admin revoke end all open sessions.';

COMMENT ON COLUMN iam.user_session.token_hash IS 'SHA-256 of the refresh token; the token itself is never stored. SENSITIVE.';

COMMENT ON COLUMN iam.user_session.campus_id IS 'Campus context selected in the session (X-Campus-Id); NULL = org-wide view.';

COMMENT ON COLUMN iam.user_session.end_reason IS 'Why the session ended: logout, expired, revoked (by an admin), password_changed or locked. Set together with ended_at.';

CREATE INDEX ix_user_session_app_user_id ON iam.user_session (app_user_id, started_at DESC);

CREATE INDEX ix_user_session_campus_id ON iam.user_session (campus_id)
WHERE
    campus_id IS NOT NULL;

CREATE INDEX ix_user_session_open ON iam.user_session (expires_at)
WHERE
    ended_at IS NULL;

-- -----------------------------------------------------------------------------
-- login_attempt — every sign-in attempt, successful or not
-- -----------------------------------------------------------------------------
CREATE TABLE iam.login_attempt (
    login_attempt_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    app_user_id uuid REFERENCES iam.app_user (app_user_id),
    username_entered varchar(254) NOT NULL,
    attempted_at timestamptz NOT NULL DEFAULT now(),
    is_success boolean NOT NULL,
    failure_reason varchar(20),
    ip_address inet,
    user_agent text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_login_attempt_failure_reason CHECK (
        failure_reason IN (
            'bad_password',
            'unknown_user',
            'locked',
            'disabled',
            'mfa_failed',
            'expired_password'
        )
    ),
    CONSTRAINT ck_login_attempt_outcome CHECK (
        (
            is_success
            AND failure_reason IS NULL
            AND app_user_id IS NOT NULL
        )
        OR (
            NOT is_success
            AND failure_reason IS NOT NULL
        )
    ),
    CONSTRAINT ck_login_attempt_unknown_user CHECK (
        (
            failure_reason = 'unknown_user'
        ) = (app_user_id IS NULL)
    )
);

COMMENT ON TABLE iam.login_attempt IS 'Append-only log of sign-in attempts (login history, brute-force detection). Inserting a row updates the account counters (trg_login_attempt_track).';

COMMENT ON COLUMN iam.login_attempt.app_user_id IS 'Account the username resolved to; NULL when the username is unknown (failure_reason = unknown_user).';

COMMENT ON COLUMN iam.login_attempt.username_entered IS 'Username or e-mail exactly as typed (kept for unknown-user attempts).';

COMMENT ON COLUMN iam.login_attempt.failure_reason IS 'NULL on success; otherwise bad_password, unknown_user, locked, disabled, mfa_failed or expired_password.';

CREATE INDEX ix_login_attempt_app_user_id ON iam.login_attempt (
    app_user_id,
    attempted_at DESC
)
WHERE
    app_user_id IS NOT NULL;

CREATE INDEX ix_login_attempt_attempted_at ON iam.login_attempt (attempted_at DESC);

CREATE INDEX ix_login_attempt_ip_failed ON iam.login_attempt (ip_address, attempted_at)
WHERE
    NOT is_success;

-- -----------------------------------------------------------------------------
-- password_reset_token — self-service or admin-initiated password reset
-- -----------------------------------------------------------------------------
CREATE TABLE iam.password_reset_token (
    password_reset_token_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    app_user_id uuid NOT NULL REFERENCES iam.app_user (app_user_id) ON DELETE CASCADE,
    token_hash text NOT NULL,
    channel varchar(10) NOT NULL DEFAULT 'email',
    requested_at timestamptz NOT NULL DEFAULT now(),
    requested_ip inet,
    issued_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    expires_at timestamptz NOT NULL,
    used_at timestamptz,
    invalidated_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_password_reset_token_token_hash UNIQUE (token_hash),
    CONSTRAINT ck_password_reset_token_channel CHECK (
        channel IN ('email', 'sms', 'admin')
    ),
    CONSTRAINT ck_password_reset_token_expiry CHECK (
        expires_at > requested_at
        AND expires_at <= requested_at + interval '72 hours'
    ),
    CONSTRAINT ck_password_reset_token_used CHECK (
        used_at IS NULL
        OR used_at BETWEEN requested_at AND expires_at
    ),
    CONSTRAINT ck_password_reset_token_admin CHECK (
        (channel = 'admin') = (issued_by_user_id IS NOT NULL)
    ),
    CONSTRAINT ck_password_reset_token_invalidated CHECK (
        invalidated_at IS NULL
        OR (
            used_at IS NULL
            AND invalidated_at >= requested_at
        )
    )
);

COMMENT ON TABLE iam.password_reset_token IS 'One-time password reset token, requested by the user (email, sms) or issued by an administrator (admin). Single use; at most one live token (neither used nor invalidated) per user (uix_password_reset_token_open).';

COMMENT ON COLUMN iam.password_reset_token.token_hash IS 'SHA-256 of the token sent to the user; never stored in clear. SENSITIVE.';

COMMENT ON COLUMN iam.password_reset_token.channel IS 'email or sms (self-service link or code) or admin (reset by an administrator, who must be recorded in issued_by_user_id).';

COMMENT ON COLUMN iam.password_reset_token.expires_at IS 'Token expiry, at most 72 hours after the request.';

COMMENT ON COLUMN iam.password_reset_token.used_at IS 'When the token was redeemed; NULL = unused.';

COMMENT ON COLUMN iam.password_reset_token.invalidated_at IS 'When an unused token was superseded: a new request (self-service or admin) sets it on the older live token in the same transaction, even when that token has already expired. A token is open while used_at and invalidated_at are NULL and expires_at is in the future.';

CREATE INDEX ix_password_reset_token_app_user_id ON iam.password_reset_token (app_user_id);

CREATE INDEX ix_password_reset_token_issued_by_user_id ON iam.password_reset_token (issued_by_user_id)
WHERE
    issued_by_user_id IS NOT NULL;

CREATE UNIQUE INDEX uix_password_reset_token_open ON iam.password_reset_token (app_user_id)
WHERE
    used_at IS NULL
    AND invalidated_at IS NULL;

-- -----------------------------------------------------------------------------
-- Business rules
-- -----------------------------------------------------------------------------
CREATE FUNCTION iam.tg_user_role_scope() RETURNS trigger
  LANGUAGE plpgsql
AS $$
DECLARE
  v_org_wide boolean;
BEGIN
  SELECT r.is_org_wide INTO v_org_wide FROM iam.role r WHERE r.role_code = NEW.role_code;
  IF v_org_wide AND NEW.campus_id IS NOT NULL THEN
      RAISE EXCEPTION 'role % is organization-wide; campus_id must be NULL', NEW.role_code
          USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_user_role_scope';
  ELSIF NOT v_org_wide AND NEW.campus_id IS NULL THEN
      RAISE EXCEPTION 'role % is campus-scoped; campus_id is required', NEW.role_code
          USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_user_role_scope';
  END IF;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION iam.tg_user_role_scope () IS 'BEFORE INSERT/UPDATE on user_role: org-wide roles (iam.role.is_org_wide) must have campus_id NULL, campus roles must name a campus.';

CREATE TRIGGER trg_user_role_scope
  BEFORE INSERT OR UPDATE OF role_code, campus_id ON iam.user_role
  FOR EACH ROW EXECUTE FUNCTION iam.tg_user_role_scope();

CREATE FUNCTION iam.tg_login_attempt_track() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.app_user_id IS NULL THEN
      RETURN NULL;
  END IF;
  IF NEW.is_success THEN
      UPDATE iam.app_user
         SET failed_login_count = 0,
             last_login_at = greatest(coalesce(last_login_at, NEW.attempted_at), NEW.attempted_at)
       WHERE app_user_id = NEW.app_user_id
         AND (failed_login_count <> 0 OR last_login_at IS DISTINCT FROM
              greatest(coalesce(last_login_at, NEW.attempted_at), NEW.attempted_at));
  ELSIF NEW.failure_reason IN ('bad_password', 'mfa_failed') THEN
      UPDATE iam.app_user
         SET failed_login_count = failed_login_count + 1,
             status = CASE WHEN failed_login_count + 1 >= 5 AND status = 'active'
                           THEN 'locked'::iam.user_status ELSE status END,
             locked_until = CASE WHEN failed_login_count + 1 >= 5 AND status = 'active'
                                 THEN NEW.attempted_at + interval '15 minutes' ELSE locked_until END
       WHERE app_user_id = NEW.app_user_id;
  END IF;
  RETURN NULL;
END;
$$;

COMMENT ON FUNCTION iam.tg_login_attempt_track () IS 'AFTER INSERT on login_attempt: a success resets failed_login_count and advances last_login_at; a bad password or MFA failure increments the counter, and the fifth consecutive failure locks an active account for 15 minutes.';

CREATE TRIGGER trg_login_attempt_track
  AFTER INSERT ON iam.login_attempt
  FOR EACH ROW EXECUTE FUNCTION iam.tg_login_attempt_track();

CREATE FUNCTION iam.tg_app_user_end_sessions() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE iam.user_session
     SET ended_at = now(),
         end_reason = CASE WHEN NEW.status IN ('locked', 'disabled') THEN 'locked' ELSE 'password_changed' END
   WHERE app_user_id = NEW.app_user_id
     AND ended_at IS NULL;
  RETURN NULL;
END;
$$;

COMMENT ON FUNCTION iam.tg_app_user_end_sessions () IS 'AFTER UPDATE on app_user: locking or disabling an account, or changing its password, ends every open session of the user.';

CREATE TRIGGER trg_app_user_end_sessions
  AFTER UPDATE OF status, password_hash ON iam.app_user
  FOR EACH ROW
  WHEN ((NEW.status IN ('locked', 'disabled') AND OLD.status IS DISTINCT FROM NEW.status)
        OR OLD.password_hash IS DISTINCT FROM NEW.password_hash)
  EXECUTE FUNCTION iam.tg_app_user_end_sessions();

CREATE FUNCTION iam.fn_user_has_permission(p_app_user_id uuid, p_permission_code text,
                                         p_campus_id uuid DEFAULT NULL, p_on date DEFAULT current_date)
  RETURNS boolean
  LANGUAGE sql STABLE
AS $$
  SELECT EXISTS (
      SELECT 1
        FROM iam.user_role ur
        JOIN iam.app_user au ON au.app_user_id = ur.app_user_id
        JOIN iam.role_permission rp ON rp.role_code = ur.role_code
       WHERE ur.app_user_id = p_app_user_id
         AND au.status = 'active'
         AND au.deleted_at IS NULL
         AND ur.revoked_at IS NULL
         AND p_on >= ur.valid_from
         AND (ur.valid_to IS NULL OR p_on <= ur.valid_to)
         AND (ur.campus_id IS NULL OR ur.campus_id = p_campus_id)
         AND rp.permission_code = p_permission_code)
$$;

COMMENT ON FUNCTION iam.fn_user_has_permission (uuid, text, uuid, date) IS 'True when an active user holds, on the given date, a live grant that carries the permission on the given campus (org-wide grants match every campus).';

-- =============================================================================
-- 13 · docs — stored files, person documents, certificate templates, issued certificates
-- Module doc: docs/modules/13-docs.md
-- Depends on: core (campus), people (person, gender-free), iam (app_user).
-- docs.file is the single catalogue of binary objects (the bytes live in object
-- storage; only metadata is kept here). Every other module points at docs.file
-- instead of storing paths, so retention, virus scanning and access rules are
-- applied in one place. core.organization.logo_file_id and
-- people.person.photo_file_id point here through 80_deferred_fks.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs (fixed workflow states, docs/01-conventions.md §6)
-- -----------------------------------------------------------------------------
CREATE TYPE docs.verification_status AS ENUM ('pending', 'verified', 'rejected', 'expired');

COMMENT ON TYPE docs.verification_status IS 'Verification workflow of a person_document: pending → verified or rejected; verified documents with a past expires_on become expired (nightly job).';

CREATE TYPE docs.certificate_status AS ENUM ('requested', 'approved', 'issued', 'rejected', 'revoked');

COMMENT ON TYPE docs.certificate_status IS 'Certificate workflow: requested → approved → issued (→ revoked); requested or approved → rejected.';

CREATE SEQUENCE docs.certificate_no_seq START WITH 100;

COMMENT ON SEQUENCE docs.certificate_no_seq IS 'Running number used by docs.tg_issued_certificate_issue() to build issued_certificate.certificate_no.';

-- -----------------------------------------------------------------------------
-- file — metadata of every stored binary object
-- -----------------------------------------------------------------------------
CREATE TABLE docs.file (
    file_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    file_name text NOT NULL,
    mime_type varchar(100) NOT NULL,
    size_bytes bigint NOT NULL,
    storage_provider varchar(20) NOT NULL DEFAULT 's3',
    storage_key text NOT NULL,
    checksum_sha256 char(64),
    owner_module varchar(30) NOT NULL,
    visibility varchar(10) NOT NULL DEFAULT 'private',
    scan_status varchar(10) NOT NULL DEFAULT 'pending',
    description text,
    uploaded_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    uploaded_at timestamptz NOT NULL DEFAULT now(),
    retention_until date,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_file_storage_key UNIQUE (storage_provider, storage_key),
    CONSTRAINT ck_file_size CHECK (
        size_bytes BETWEEN 0 AND 524288000
    ),
    CONSTRAINT ck_file_storage_provider CHECK (
        storage_provider IN (
            's3',
            'azure_blob',
            'gcs',
            'local'
        )
    ),
    CONSTRAINT ck_file_visibility CHECK (
        visibility IN (
            'private',
            'internal',
            'public'
        )
    ),
    CONSTRAINT ck_file_scan_status CHECK (
        scan_status IN (
            'pending',
            'clean',
            'infected'
        )
    ),
    CONSTRAINT ck_file_checksum CHECK (
        checksum_sha256 ~ '^[0-9a-f]{64}$'
    ),
    CONSTRAINT ck_file_public_clean CHECK (
        visibility <> 'public'
        OR scan_status = 'clean'
    )
);

COMMENT ON TABLE docs.file IS 'Metadata of every stored file (photos, scans, generated PDFs, templates). The bytes live in object storage under storage_key; other modules reference file_id.';

COMMENT ON COLUMN docs.file.file_name IS 'Download name shown to users, e.g. payslip-priya-2026-09.pdf.';

COMMENT ON COLUMN docs.file.size_bytes IS 'Object size in bytes; uploads above 500 MB are rejected (ck_file_size).';

COMMENT ON COLUMN docs.file.storage_provider IS 's3, azure_blob, gcs or local (development).';

COMMENT ON COLUMN docs.file.storage_key IS 'Object key (path) inside the provider bucket; unique per provider.';

COMMENT ON COLUMN docs.file.checksum_sha256 IS 'Lower-case hex SHA-256 of the content; used for de-duplication and tamper checks of issued certificates.';

COMMENT ON COLUMN docs.file.owner_module IS 'Schema of the module that owns the file (core, people, docs, hr, admission, lms, exam, finance, health, comms, events …); drives retention policy.';

COMMENT ON COLUMN docs.file.visibility IS 'private = owner and authorised staff; internal = any signed-in user of the campus; public = anonymous link (logos, posters). Public files must be scanned clean (ck_file_public_clean).';

COMMENT ON COLUMN docs.file.scan_status IS 'Antivirus result: pending until scanned; infected files are quarantined and never served.';

COMMENT ON COLUMN docs.file.uploaded_by_user_id IS 'Account that uploaded the file; NULL for files generated by the system (payslips, certificates).';

COMMENT ON COLUMN docs.file.retention_until IS 'Date after which the object may be purged by the retention job (NULL = keep).';

CREATE INDEX ix_file_uploaded_by_user_id ON docs.file (uploaded_by_user_id)
WHERE
    uploaded_by_user_id IS NOT NULL;

CREATE INDEX ix_file_owner_module ON docs.file (owner_module, uploaded_at);

CREATE INDEX ix_file_checksum_sha256 ON docs.file (checksum_sha256)
WHERE
    checksum_sha256 IS NOT NULL;

-- -----------------------------------------------------------------------------
-- document_type — lookup: kinds of personal documents collected
-- -----------------------------------------------------------------------------
CREATE TABLE docs.document_type (
    document_type_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    applies_to varchar(10) NOT NULL DEFAULT 'any',
    is_identity boolean NOT NULL DEFAULT false,
    requires_verification boolean NOT NULL DEFAULT true,
    has_expiry boolean NOT NULL DEFAULT false,
    max_size_mb smallint NOT NULL DEFAULT 10,
    allowed_mime_types text [] NOT NULL DEFAULT ARRAY[
        'application/pdf',
        'image/jpeg',
        'image/png'
    ],
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_document_type_applies_to CHECK (
        applies_to IN (
            'student',
            'staff',
            'guardian',
            'applicant',
            'any'
        )
    ),
    CONSTRAINT ck_document_type_max_size CHECK (max_size_mb BETWEEN 1 AND 100)
);

COMMENT ON TABLE docs.document_type IS 'Lookup of personal document kinds (birth certificate, passport, degree …) with upload and verification rules. Codes listed in docs/01-conventions.md §12.';

COMMENT ON COLUMN docs.document_type.applies_to IS 'Persona the document is normally collected from: student, staff, guardian, applicant or any.';

COMMENT ON COLUMN docs.document_type.is_identity IS 'True for proof-of-identity documents (national id, passport, birth certificate); document_no becomes SENSITIVE.';

COMMENT ON COLUMN docs.document_type.requires_verification IS 'False for documents accepted as uploaded (e.g. photo); they are stored as verified immediately.';

COMMENT ON COLUMN docs.document_type.has_expiry IS 'True when expires_on is mandatory on person_document (passport, driving licence, background check).';

COMMENT ON COLUMN docs.document_type.allowed_mime_types IS 'MIME types the upload endpoint accepts for this kind.';

-- -----------------------------------------------------------------------------
-- person_document — documents a person has submitted, with verification
-- -----------------------------------------------------------------------------
CREATE TABLE docs.person_document (
    person_document_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    document_type_code core.code NOT NULL REFERENCES docs.document_type (document_type_code) ON UPDATE CASCADE,
    file_id uuid NOT NULL REFERENCES docs.file (file_id),
    document_no varchar(60),
    issuing_authority text,
    issued_on date,
    expires_on date,
    verification_status docs.verification_status NOT NULL DEFAULT 'pending',
    submitted_at timestamptz NOT NULL DEFAULT now(),
    verified_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    verified_at timestamptz,
    rejection_reason text,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_person_document_dates CHECK (
        expires_on IS NULL
        OR issued_on IS NULL
        OR expires_on > issued_on
    ),
    CONSTRAINT ck_person_document_decided CHECK (
        verification_status = 'pending'
        OR verified_at IS NOT NULL
    ),
    CONSTRAINT ck_person_document_rejection CHECK (
        verification_status <> 'rejected'
        OR (
            rejection_reason IS NOT NULL
            AND verified_by_user_id IS NOT NULL
        )
    )
);

COMMENT ON TABLE docs.person_document IS 'A document submitted by or for a person (student, applicant, staff, guardian): typed, backed by a docs.file and verified by the registrar, HR or nurse.';

COMMENT ON COLUMN docs.person_document.document_no IS 'Number printed on the document (passport no, certificate no). SENSITIVE for identity documents.';

COMMENT ON COLUMN docs.person_document.expires_on IS 'Expiry printed on the document; mandatory when document_type.has_expiry (trg_person_document_verify).';

COMMENT ON COLUMN docs.person_document.verification_status IS 'pending → verified or rejected by an authorised user; verified documents past expires_on become expired.';

COMMENT ON COLUMN docs.person_document.verified_by_user_id IS 'User who verified or rejected the document (registrar, HR manager, nurse). NULL only for types without verification (auto-verified on upload); mandatory for rejections.';

COMMENT ON COLUMN docs.person_document.verified_at IS 'When the verification decision was taken.';

COMMENT ON COLUMN docs.person_document.rejection_reason IS 'Required when rejected; shown to the person so they can re-upload.';

CREATE INDEX ix_person_document_person_id ON docs.person_document (person_id);

CREATE INDEX ix_person_document_document_type_code ON docs.person_document (document_type_code);

CREATE INDEX ix_person_document_file_id ON docs.person_document (file_id);

CREATE INDEX ix_person_document_verified_by_user_id ON docs.person_document (verified_by_user_id)
WHERE
    verified_by_user_id IS NOT NULL;

CREATE INDEX ix_person_document_queue ON docs.person_document (submitted_at)
WHERE
    verification_status = 'pending';

CREATE INDEX ix_person_document_expires_on ON docs.person_document (expires_on)
WHERE
    verification_status = 'verified'
    AND expires_on IS NOT NULL;
-- One live (pending or verified) document per person and type; 'other' may repeat.
CREATE UNIQUE INDEX uix_person_document_current ON docs.person_document (person_id, document_type_code)
WHERE
    verification_status IN ('pending', 'verified')
    AND document_type_code <> 'other';

-- -----------------------------------------------------------------------------
-- certificate_template — layout and numbering of a certificate kind
-- -----------------------------------------------------------------------------
CREATE TABLE docs.certificate_template (
    certificate_template_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid REFERENCES core.campus (campus_id),
    code varchar(30) NOT NULL,
    name text NOT NULL,
    certificate_type docs.certificate_type NOT NULL,
    body_template text NOT NULL,
    template_file_id uuid REFERENCES docs.file (file_id),
    number_prefix varchar(10) NOT NULL,
    validity_days smallint,
    requires_approval boolean NOT NULL DEFAULT true,
    signatory_title text NOT NULL DEFAULT 'Principal',
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_certificate_template_campus_code UNIQUE NULLS NOT DISTINCT (campus_id, code),
    CONSTRAINT ck_certificate_template_prefix CHECK (
        number_prefix ~ '^[A-Z]{2,6}$'
    ),
    CONSTRAINT ck_certificate_template_validity CHECK (
        validity_days BETWEEN 1 AND 3650
    )
);

COMMENT ON TABLE docs.certificate_template IS 'Certificate kind offered by a campus (or org-wide): bonafide, transfer, completion, experience … with merge template, numbering prefix and validity.';

COMMENT ON COLUMN docs.certificate_template.campus_id IS 'Campus that issues it; NULL = organization-wide template (e.g. staff experience certificate).';

COMMENT ON COLUMN docs.certificate_template.body_template IS 'Merge text with {{placeholders}} (full_name, admission_no, section, purpose, issued_on …) rendered into the PDF.';

COMMENT ON COLUMN docs.certificate_template.template_file_id IS 'Optional office template (DOCX) used instead of body_template for complex layouts such as the transfer certificate.';

COMMENT ON COLUMN docs.certificate_template.number_prefix IS 'Upper-case prefix of certificate_no, e.g. BON → BON-2026-00001.';

COMMENT ON COLUMN docs.certificate_template.validity_days IS 'Days an issued certificate stays valid for verification (valid_until = issued_on + validity_days); NULL = no expiry.';

COMMENT ON COLUMN docs.certificate_template.requires_approval IS 'True when a request must be approved before it can be issued; false lets the desk issue directly.';

CREATE INDEX ix_certificate_template_campus_id ON docs.certificate_template (campus_id)
WHERE
    campus_id IS NOT NULL;

CREATE INDEX ix_certificate_template_template_file_id ON docs.certificate_template (template_file_id)
WHERE
    template_file_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- issued_certificate — a certificate requested for, and issued to, a person
-- -----------------------------------------------------------------------------
CREATE TABLE docs.issued_certificate (
    issued_certificate_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    certificate_template_id uuid NOT NULL REFERENCES docs.certificate_template (certificate_template_id),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    status docs.certificate_status NOT NULL DEFAULT 'requested',
    purpose text NOT NULL,
    requested_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    requested_at timestamptz NOT NULL DEFAULT now(),
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_at timestamptz,
    certificate_no varchar(30),
    verification_code varchar(16),
    issued_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    issued_on date,
    valid_until date,
    file_id uuid REFERENCES docs.file (file_id),
    merge_data jsonb NOT NULL DEFAULT '{}'::jsonb,
    rejection_reason text,
    revoked_at timestamptz,
    revocation_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_issued_certificate_no UNIQUE (certificate_no),
    CONSTRAINT uq_issued_certificate_verification_code UNIQUE (verification_code),
    CONSTRAINT ck_issued_certificate_code CHECK (
        verification_code ~ '^[A-Z0-9]{8,16}$'
    ),
    CONSTRAINT ck_issued_certificate_issued CHECK (
        status NOT IN ('issued', 'revoked')
        OR (
            certificate_no IS NOT NULL
            AND verification_code IS NOT NULL
            AND issued_on IS NOT NULL
            AND issued_by_user_id IS NOT NULL
            AND file_id IS NOT NULL
        )
    ),
    CONSTRAINT ck_issued_certificate_approved CHECK (
        status IN ('requested', 'rejected')
        OR approved_by_user_id IS NOT NULL
        OR issued_by_user_id IS NOT NULL
    ),
    CONSTRAINT ck_issued_certificate_rejected CHECK (
        status <> 'rejected'
        OR rejection_reason IS NOT NULL
    ),
    CONSTRAINT ck_issued_certificate_revoked CHECK (
        (status = 'revoked') = (revoked_at IS NOT NULL)
        AND (
            status <> 'revoked'
            OR revocation_reason IS NOT NULL
        )
    ),
    CONSTRAINT ck_issued_certificate_validity CHECK (
        valid_until IS NULL
        OR valid_until >= issued_on
    )
);

COMMENT ON TABLE docs.issued_certificate IS 'Certificate requested for a person (student, alumnus, staff) and its life cycle: request, approval, issue with a unique number and a public verification code, rejection or revocation.';

COMMENT ON COLUMN docs.issued_certificate.status IS 'requested → approved → issued (→ revoked); requested or approved → rejected. Issued rows are immutable except for revocation (trg_issued_certificate_issue).';

COMMENT ON COLUMN docs.issued_certificate.purpose IS 'Why the certificate is needed (passport application, bus pass, internship …); printed on bonafide certificates.';

COMMENT ON COLUMN docs.issued_certificate.requested_by_user_id IS 'Account that raised the request: the person, a guardian, or the desk on their behalf.';

COMMENT ON COLUMN docs.issued_certificate.approved_by_user_id IS 'Registrar or principal who approved the request (templates with requires_approval).';

COMMENT ON COLUMN docs.issued_certificate.certificate_no IS 'Human-readable number <prefix>-<year>-<seq>, assigned on issue.';

COMMENT ON COLUMN docs.issued_certificate.verification_code IS 'Random upper-case code printed with a QR link; anyone can check authenticity at GET /api/v1/certificate-verifications?verification_code=… (docs.v_certificate_verification).';

COMMENT ON COLUMN docs.issued_certificate.valid_until IS 'Last date the certificate verifies as valid (issued_on + template validity_days).';

COMMENT ON COLUMN docs.issued_certificate.file_id IS 'Generated, signed PDF; required once issued.';

COMMENT ON COLUMN docs.issued_certificate.merge_data IS 'Snapshot of the values merged into the template at issue time, so reprints match the original even after master data changes.';

COMMENT ON COLUMN docs.issued_certificate.revocation_reason IS 'Why an issued certificate was revoked (error, fraud, superseded); revoked codes verify as invalid.';

CREATE INDEX ix_issued_certificate_certificate_template_id ON docs.issued_certificate (certificate_template_id);

CREATE INDEX ix_issued_certificate_person_id ON docs.issued_certificate (person_id);

CREATE INDEX ix_issued_certificate_file_id ON docs.issued_certificate (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_issued_certificate_requested_by_user_id ON docs.issued_certificate (requested_by_user_id)
WHERE
    requested_by_user_id IS NOT NULL;

CREATE INDEX ix_issued_certificate_approved_by_user_id ON docs.issued_certificate (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;

CREATE INDEX ix_issued_certificate_issued_by_user_id ON docs.issued_certificate (issued_by_user_id)
WHERE
    issued_by_user_id IS NOT NULL;

CREATE INDEX ix_issued_certificate_queue ON docs.issued_certificate (requested_at)
WHERE
    status IN ('requested', 'approved');
-- One open request per person and template: a second request while one is pending is a 409.
CREATE UNIQUE INDEX uix_issued_certificate_open ON docs.issued_certificate (
    person_id,
    certificate_template_id
)
WHERE
    status IN ('requested', 'approved');

-- -----------------------------------------------------------------------------
-- Business rule: verification workflow of person documents
-- -----------------------------------------------------------------------------
CREATE FUNCTION docs.tg_person_document_verify() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_type docs.document_type%ROWTYPE;
BEGIN
    SELECT * INTO v_type FROM docs.document_type WHERE document_type_code = NEW.document_type_code;
    IF v_type.has_expiry AND NEW.expires_on IS NULL THEN
        RAISE EXCEPTION 'Document type % requires an expiry date', NEW.document_type_code
            USING ERRCODE = 'check_violation', CONSTRAINT = 'ck_person_document_dates';
    END IF;
    IF TG_OP = 'INSERT' AND NOT v_type.requires_verification AND NEW.verification_status = 'pending' THEN
        NEW.verification_status := 'verified';
    END IF;
    IF TG_OP = 'UPDATE' THEN
        IF OLD.verification_status = 'verified' AND NEW.file_id IS DISTINCT FROM OLD.file_id THEN
            RAISE EXCEPTION 'A verified document cannot be replaced; upload a new document instead'
                USING ERRCODE = 'integrity_constraint_violation';
        END IF;
        IF OLD.verification_status IN ('rejected', 'expired') AND NEW.verification_status <> OLD.verification_status THEN
            RAISE EXCEPTION 'Document % is closed (%); submit a new document', OLD.person_document_id, OLD.verification_status
                USING ERRCODE = 'integrity_constraint_violation';
        END IF;
    END IF;
    IF NEW.verification_status IN ('verified', 'rejected')
       AND (TG_OP = 'INSERT' OR NEW.verification_status IS DISTINCT FROM OLD.verification_status) THEN
        NEW.verified_at := coalesce(NEW.verified_at, now());
        NEW.verified_by_user_id := coalesce(NEW.verified_by_user_id, core.fn_current_user_id());
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION docs.tg_person_document_verify () IS 'BEFORE INSERT/UPDATE on person_document: enforces expiry for has_expiry types, auto-verifies types without verification, stamps verifier and time, keeps verified files immutable and closed rows closed.';

CREATE TRIGGER trg_person_document_verify
    BEFORE INSERT OR UPDATE ON docs.person_document
    FOR EACH ROW EXECUTE FUNCTION docs.tg_person_document_verify();

-- -----------------------------------------------------------------------------
-- Business rule: certificate workflow, numbering and immutability
-- -----------------------------------------------------------------------------
CREATE FUNCTION docs.tg_issued_certificate_issue() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_tpl docs.certificate_template%ROWTYPE;
BEGIN
    SELECT * INTO v_tpl FROM docs.certificate_template WHERE certificate_template_id = NEW.certificate_template_id;
    IF TG_OP = 'INSERT' AND NOT v_tpl.is_active THEN
        RAISE EXCEPTION 'Certificate template % is inactive', v_tpl.code USING ERRCODE = 'check_violation';
    END IF;
    IF TG_OP = 'UPDATE' THEN
        IF OLD.status IN ('rejected', 'revoked') THEN
            RAISE EXCEPTION 'Certificate % is closed (%)', OLD.issued_certificate_id, OLD.status
                USING ERRCODE = 'integrity_constraint_violation';
        END IF;
        IF OLD.status = 'issued' AND (NEW.status <> 'revoked'
               OR NEW.certificate_no IS DISTINCT FROM OLD.certificate_no
               OR NEW.verification_code IS DISTINCT FROM OLD.verification_code
               OR NEW.file_id IS DISTINCT FROM OLD.file_id
               OR NEW.merge_data IS DISTINCT FROM OLD.merge_data) THEN
            RAISE EXCEPTION 'Issued certificate % can only be revoked', OLD.certificate_no
                USING ERRCODE = 'integrity_constraint_violation';
        END IF;
        IF NEW.status = 'issued' AND OLD.status = 'requested' AND v_tpl.requires_approval THEN
            RAISE EXCEPTION 'Template % requires approval before issue', v_tpl.code
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
            NEW.approved_at := coalesce(NEW.approved_at, now());
            NEW.approved_by_user_id := coalesce(NEW.approved_by_user_id, core.fn_current_user_id());
        END IF;
        IF NEW.status = 'revoked' AND OLD.status = 'issued' THEN
            NEW.revoked_at := coalesce(NEW.revoked_at, now());
        END IF;
    END IF;
    IF NEW.status = 'issued' AND (TG_OP = 'INSERT' OR OLD.status <> 'issued') THEN
        NEW.issued_on := coalesce(NEW.issued_on, current_date);
        NEW.issued_by_user_id := coalesce(NEW.issued_by_user_id, core.fn_current_user_id());
        NEW.certificate_no := coalesce(NEW.certificate_no,
            v_tpl.number_prefix || '-' || to_char(NEW.issued_on, 'YYYY') || '-'
            || lpad(nextval('docs.certificate_no_seq')::text, 5, '0'));
        NEW.verification_code := coalesce(NEW.verification_code,
            upper(substr(md5(gen_random_uuid()::text), 1, 10)));
        IF NEW.valid_until IS NULL AND v_tpl.validity_days IS NOT NULL THEN
            NEW.valid_until := NEW.issued_on + v_tpl.validity_days;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION docs.tg_issued_certificate_issue () IS 'BEFORE INSERT/UPDATE on issued_certificate: blocks inactive templates and issue without required approval, stamps approver, assigns certificate_no, verification_code and valid_until on issue, and keeps issued rows immutable except for revocation.';

CREATE TRIGGER trg_issued_certificate_issue
    BEFORE INSERT OR UPDATE ON docs.issued_certificate
    FOR EACH ROW EXECUTE FUNCTION docs.tg_issued_certificate_issue();

-- -----------------------------------------------------------------------------
-- View: public certificate check by verification code (minimal fields, §7.10)
-- -----------------------------------------------------------------------------
CREATE VIEW docs.v_certificate_verification AS
SELECT
    ic.verification_code,
    CASE
        WHEN ic.status = 'revoked' THEN 'revoked'
        WHEN ic.valid_until < current_date THEN 'expired'
        ELSE 'valid'
    END AS verification_result,
    p.full_name AS holder_name,
    ct.certificate_type,
    ct.name AS certificate_name,
    ic.certificate_no,
    ic.issued_on,
    ic.valid_until,
    ic.status,
    ic.revoked_at
FROM docs.issued_certificate ic
    JOIN docs.certificate_template ct ON ct.certificate_template_id = ic.certificate_template_id
    JOIN people.person p ON p.person_id = ic.person_id
WHERE
    ic.status IN ('issued', 'revoked');

COMMENT ON VIEW docs.v_certificate_verification IS 'Public certificate check: one row per issued or revoked certificate with only the holder name, certificate type and name, number, issue and validity dates, status and the derived verification_result (valid, expired, revoked). No ids or personal data beyond the name. Backs the unauthenticated /api/v1/certificate-verifications?verification_code=.';

COMMENT ON COLUMN docs.v_certificate_verification.verification_result IS 'revoked when the certificate was revoked, expired when valid_until has passed, otherwise valid.';

-- =============================================================================
-- 14 · hr — staff, qualifications, experience, leave, salary structures, payroll
-- Module doc: docs/modules/14-hr.md
-- Depends on: core (campus, department), people (person, gender), iam (app_user),
-- docs (file).
-- hr.staff is the employment role of a people.person: teaching, non-teaching and
-- administrative employees share one table, told apart by designation and
-- staff_category. core.campus.principal_staff_id and core.department.head_staff_id
-- point here through 80_deferred_fks.sql.
-- Salary, bank and tax columns are SENSITIVE (docs/01-conventions.md §7.10).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- designation — lookup: job titles, each carrying a staff category
-- -----------------------------------------------------------------------------
CREATE TABLE hr.designation (
    designation_code core.code PRIMARY KEY,
    name text NOT NULL,
    staff_category hr.staff_category NOT NULL,
    description text,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid
);

COMMENT ON TABLE hr.designation IS 'Lookup of job titles (teacher, professor, accountant, driver …). Codes listed in docs/01-conventions.md §12.';

COMMENT ON COLUMN hr.designation.staff_category IS 'Default category (teaching, non_teaching, administrative) copied to hr.staff.staff_category on hire.';

-- -----------------------------------------------------------------------------
-- staff — employment record of a person
-- -----------------------------------------------------------------------------
CREATE TABLE hr.staff (
    staff_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    department_id uuid REFERENCES core.department (department_id),
    designation_code core.code NOT NULL REFERENCES hr.designation (designation_code) ON UPDATE CASCADE,
    employee_no varchar(20) NOT NULL,
    staff_category hr.staff_category NOT NULL,
    employment_type hr.employment_type NOT NULL DEFAULT 'permanent',
    status hr.staff_status NOT NULL DEFAULT 'active',
    joined_on date NOT NULL,
    probation_end_on date,
    confirmed_on date,
    exit_on date,
    exit_reason text,
    reporting_to_staff_id uuid REFERENCES hr.staff (staff_id),
    work_email core.email,
    work_phone core.phone,
    max_weekly_periods smallint,
    notice_period_days smallint NOT NULL DEFAULT 30,
    tax_id varchar(30),
    bank_account_name text,
    bank_account_no varchar(34),
    bank_routing_code varchar(20),
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT uq_staff_employee_no UNIQUE (employee_no),
    CONSTRAINT uq_staff_person_id UNIQUE (person_id),
    CONSTRAINT uq_staff_work_email UNIQUE (work_email),
    CONSTRAINT ck_staff_exit CHECK (
        (
            status IN (
                'resigned',
                'retired',
                'terminated'
            )
        ) = (exit_on IS NOT NULL)
    ),
    CONSTRAINT ck_staff_exit_on CHECK (exit_on >= joined_on),
    CONSTRAINT ck_staff_probation CHECK (probation_end_on >= joined_on),
    CONSTRAINT ck_staff_confirmed CHECK (confirmed_on >= joined_on),
    CONSTRAINT ck_staff_reporting_self CHECK (
        reporting_to_staff_id <> staff_id
    ),
    CONSTRAINT ck_staff_weekly_periods CHECK (
        max_weekly_periods BETWEEN 0 AND 60
    ),
    CONSTRAINT ck_staff_notice_period CHECK (
        notice_period_days BETWEEN 0 AND 365
    )
);

COMMENT ON TABLE hr.staff IS 'Employment role of a person: every teacher, non-teaching and administrative employee, with base campus, department, designation, reporting line and payroll details. Soft-deleted only.';

COMMENT ON COLUMN hr.staff.campus_id IS 'Base campus for payroll, attendance and timetabling. Organization-wide roles (group director, HR manager) are granted in iam.user_role; their holders still have a base campus.';

COMMENT ON COLUMN hr.staff.employee_no IS 'Human-readable employee number printed on ID cards and payslips (GW-1001 …).';

COMMENT ON COLUMN hr.staff.staff_category IS 'teaching, non_teaching or administrative; defaults to the designation category (trg_staff_defaults) and drives leave and timetable eligibility.';

COMMENT ON COLUMN hr.staff.status IS 'active, on_leave (long leave), suspended, resigned, retired or terminated. Exit statuses require exit_on (ck_staff_exit).';

COMMENT ON COLUMN hr.staff.probation_end_on IS 'End of the probation period; confirmed_on is set when the employee is confirmed.';

COMMENT ON COLUMN hr.staff.exit_on IS 'Last working day; set together with an exit status.';

COMMENT ON COLUMN hr.staff.reporting_to_staff_id IS 'Line manager; receives leave requests for first-level approval.';

COMMENT ON COLUMN hr.staff.work_email IS 'Official e-mail (first.last@greenwood.edu).';

COMMENT ON COLUMN hr.staff.max_weekly_periods IS 'Maximum teaching periods per week used by the timetable load check; NULL for non-teaching staff.';

COMMENT ON COLUMN hr.staff.tax_id IS 'Taxpayer identification number used on payslips and tax filings. SENSITIVE.';

COMMENT ON COLUMN hr.staff.bank_account_name IS 'Account holder name for salary transfer. SENSITIVE.';

COMMENT ON COLUMN hr.staff.bank_account_no IS 'Salary bank account number or IBAN. SENSITIVE.';

COMMENT ON COLUMN hr.staff.bank_routing_code IS 'Bank routing, sort or IFSC code. SENSITIVE.';

CREATE INDEX ix_staff_campus_id ON hr.staff (campus_id);

CREATE INDEX ix_staff_department_id ON hr.staff (department_id)
WHERE
    department_id IS NOT NULL;

CREATE INDEX ix_staff_designation_code ON hr.staff (designation_code);

CREATE INDEX ix_staff_reporting_to_staff_id ON hr.staff (reporting_to_staff_id)
WHERE
    reporting_to_staff_id IS NOT NULL;

CREATE INDEX ix_staff_active ON hr.staff (campus_id, staff_category)
WHERE
    deleted_at IS NULL
    AND status IN ('active', 'on_leave');

-- -----------------------------------------------------------------------------
-- staff_qualification — degrees, diplomas and certifications
-- -----------------------------------------------------------------------------
CREATE TABLE hr.staff_qualification (
    staff_qualification_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id) ON DELETE CASCADE,
    qualification_level varchar(20) NOT NULL,
    degree_name text NOT NULL,
    specialization text,
    institution text NOT NULL,
    year_completed smallint,
    grade_or_score varchar(20),
    is_highest boolean NOT NULL DEFAULT false,
    file_id uuid REFERENCES docs.file (file_id),
    verified_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    verified_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_staff_qualification_degree UNIQUE (
        staff_id,
        degree_name,
        institution
    ),
    CONSTRAINT ck_staff_qualification_level CHECK (
        qualification_level IN (
            'secondary',
            'diploma',
            'bachelor',
            'master',
            'doctorate',
            'certification',
            'other'
        )
    ),
    CONSTRAINT ck_staff_qualification_year CHECK (
        year_completed BETWEEN 1950 AND 2100
    ),
    CONSTRAINT ck_staff_qualification_verified CHECK (
        (verified_at IS NULL) = (verified_by_user_id IS NULL)
    )
);

COMMENT ON TABLE hr.staff_qualification IS 'Academic and professional qualifications of a staff member, optionally backed by a scanned certificate and verified by HR.';

COMMENT ON COLUMN hr.staff_qualification.qualification_level IS 'secondary, diploma, bachelor, master, doctorate, certification or other; drives eligibility reports (e.g. teachers without a teaching degree).';

COMMENT ON COLUMN hr.staff_qualification.is_highest IS 'Highest qualification shown on the staff profile; at most one per staff (uix_staff_qualification_highest).';

COMMENT ON COLUMN hr.staff_qualification.file_id IS 'Scanned degree or certificate (docs.file).';

COMMENT ON COLUMN hr.staff_qualification.verified_by_user_id IS 'HR user who checked the original document; set together with verified_at.';

CREATE INDEX ix_staff_qualification_file_id ON hr.staff_qualification (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_staff_qualification_verified_by_user_id ON hr.staff_qualification (verified_by_user_id)
WHERE
    verified_by_user_id IS NOT NULL;

CREATE UNIQUE INDEX uix_staff_qualification_highest ON hr.staff_qualification (staff_id)
WHERE
    is_highest;

-- -----------------------------------------------------------------------------
-- staff_experience — employment history before joining
-- -----------------------------------------------------------------------------
CREATE TABLE hr.staff_experience (
    staff_experience_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id) ON DELETE CASCADE,
    employer_name text NOT NULL,
    job_title text NOT NULL,
    location text,
    start_date date NOT NULL,
    end_date date,
    responsibilities text,
    reason_for_leaving text,
    is_verified boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_staff_experience_job UNIQUE (
        staff_id,
        employer_name,
        start_date
    ),
    CONSTRAINT ck_staff_experience_dates CHECK (end_date >= start_date)
);

COMMENT ON TABLE hr.staff_experience IS 'Previous employment of a staff member (employer, title, period), used for seniority and pay fixation.';

COMMENT ON COLUMN hr.staff_experience.end_date IS 'Last day with that employer; NULL only while a concurrent part-time role continues.';

COMMENT ON COLUMN hr.staff_experience.is_verified IS 'True once HR has received an experience letter or reference check.';

-- -----------------------------------------------------------------------------
-- leave_type — lookup: kinds of staff leave and their rules
-- -----------------------------------------------------------------------------
CREATE TABLE hr.leave_type (
    leave_type_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    is_paid boolean NOT NULL DEFAULT true,
    is_balance_tracked boolean NOT NULL DEFAULT true,
    annual_quota_days numeric(5, 1),
    carry_forward_max_days numeric(5, 1) NOT NULL DEFAULT 0,
    max_consecutive_days smallint,
    allows_half_day boolean NOT NULL DEFAULT true,
    requires_document_after_days smallint,
    applicable_category hr.staff_category,
    applicable_gender_code core.code REFERENCES people.gender (gender_code) ON UPDATE CASCADE,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_leave_type_quota CHECK (
        NOT is_balance_tracked
        OR annual_quota_days IS NOT NULL
    ),
    CONSTRAINT ck_leave_type_quota_range CHECK (
        annual_quota_days BETWEEN 0 AND 365
    ),
    CONSTRAINT ck_leave_type_carry_forward CHECK (carry_forward_max_days >= 0),
    CONSTRAINT ck_leave_type_consecutive CHECK (max_consecutive_days > 0)
);

COMMENT ON TABLE hr.leave_type IS 'Lookup of staff leave kinds (casual, sick, earned, maternity …) with quota, carry-forward, half-day and eligibility rules.';

COMMENT ON COLUMN hr.leave_type.is_paid IS 'False for leave without pay; unpaid days reduce paid_days on the payslip.';

COMMENT ON COLUMN hr.leave_type.is_balance_tracked IS 'True when approvals consume hr.leave_balance; false for unpaid leave.';

COMMENT ON COLUMN hr.leave_type.annual_quota_days IS 'Default yearly entitlement in days for a full-time employee; part-timers get a pro-rated leave_balance.';

COMMENT ON COLUMN hr.leave_type.carry_forward_max_days IS 'Maximum unused days carried into the next leave year (leave_balance.opening_days).';

COMMENT ON COLUMN hr.leave_type.max_consecutive_days IS 'Longest single request allowed in working days; NULL = no limit.';

COMMENT ON COLUMN hr.leave_type.requires_document_after_days IS 'Requests longer than this many days must attach a document (e.g. medical certificate after 2 sick days); checked by the application.';

COMMENT ON COLUMN hr.leave_type.applicable_category IS 'Restricts the type to one staff category (e.g. professional development for teaching staff); NULL = all.';

COMMENT ON COLUMN hr.leave_type.applicable_gender_code IS 'Restricts the type to one gender where the policy requires it; NULL = all.';

CREATE INDEX ix_leave_type_applicable_gender_code ON hr.leave_type (applicable_gender_code)
WHERE
    applicable_gender_code IS NOT NULL;

-- -----------------------------------------------------------------------------
-- leave_balance — entitlement and usage per staff, leave type and leave year
-- -----------------------------------------------------------------------------
CREATE TABLE hr.leave_balance (
    leave_balance_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    leave_type_code core.code NOT NULL REFERENCES hr.leave_type (leave_type_code) ON UPDATE CASCADE,
    period_start_on date NOT NULL,
    period_end_on date NOT NULL,
    opening_days numeric(5, 1) NOT NULL DEFAULT 0,
    accrued_days numeric(5, 1) NOT NULL DEFAULT 0,
    adjusted_days numeric(5, 1) NOT NULL DEFAULT 0,
    used_days numeric(5, 1) NOT NULL DEFAULT 0,
    available_days numeric(5, 1) GENERATED ALWAYS AS (
        opening_days + accrued_days + adjusted_days - used_days
    ) STORED,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    period daterange GENERATED ALWAYS AS (
        daterange (
            period_start_on,
            period_end_on,
            '[]'
        )
    ) STORED,
    CONSTRAINT uq_leave_balance_staff_type_period UNIQUE (
        staff_id,
        leave_type_code,
        period_start_on
    ),
    CONSTRAINT ck_leave_balance_period CHECK (
        period_end_on > period_start_on
    ),
    CONSTRAINT ck_leave_balance_days CHECK (
        opening_days >= 0
        AND accrued_days >= 0
        AND used_days >= 0
    ),
    CONSTRAINT ck_leave_balance_not_overdrawn CHECK (
        opening_days + accrued_days + adjusted_days - used_days >= 0
    ),
    CONSTRAINT ex_leave_balance_period_overlap EXCLUDE USING gist (
        staff_id
        WITH
            =,
            leave_type_code
        WITH
            =,
            period
        WITH
            &&
    )
);

COMMENT ON TABLE hr.leave_balance IS 'Leave account of a staff member for one leave type and leave year: carried-forward, accrued, adjusted and used days. used_days is maintained by trg_leave_request_balance.';

COMMENT ON COLUMN hr.leave_balance.period_start_on IS 'First day of the leave year (Greenwood uses 1 August to 31 July).';

COMMENT ON COLUMN hr.leave_balance.opening_days IS 'Days carried forward from the previous leave year (capped by leave_type.carry_forward_max_days).';

COMMENT ON COLUMN hr.leave_balance.accrued_days IS 'Entitlement credited for this leave year (pro-rated for part-time staff and mid-year joiners).';

COMMENT ON COLUMN hr.leave_balance.adjusted_days IS 'Signed manual correction by HR (e.g. compensatory days for weekend duty, encashment).';

COMMENT ON COLUMN hr.leave_balance.used_days IS 'Working days of approved leave in this period; maintained by trigger, never edited by hand.';

COMMENT ON COLUMN hr.leave_balance.available_days IS 'Generated: opening + accrued + adjusted - used. Approvals that would make it negative are rejected (ck_leave_balance_not_overdrawn).';

COMMENT ON COLUMN hr.leave_balance.period IS 'Generated daterange of the leave year; ex_leave_balance_period_overlap keeps one account per staff, type and day.';

CREATE INDEX ix_leave_balance_leave_type_code ON hr.leave_balance (leave_type_code);

-- -----------------------------------------------------------------------------
-- leave_request — a staff leave application and its approval
-- -----------------------------------------------------------------------------
CREATE TABLE hr.leave_request (
    leave_request_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    leave_type_code core.code NOT NULL REFERENCES hr.leave_type (leave_type_code) ON UPDATE CASCADE,
    start_date date NOT NULL,
    end_date date NOT NULL,
    is_half_day boolean NOT NULL DEFAULT false,
    half_day_session varchar(2),
    leave_days numeric(5, 1) NOT NULL,
    reason text NOT NULL,
    contact_during_leave text,
    substitute_staff_id uuid REFERENCES hr.staff (staff_id),
    file_id uuid REFERENCES docs.file (file_id),
    status core.approval_status NOT NULL DEFAULT 'pending',
    applied_at timestamptz NOT NULL DEFAULT now(),
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    decided_at timestamptz,
    decision_note text,
    cancelled_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    leave_period daterange GENERATED ALWAYS AS (
        daterange (start_date, end_date, '[]')
    ) STORED,
    CONSTRAINT ck_leave_request_dates CHECK (end_date >= start_date),
    CONSTRAINT ck_leave_request_half_day CHECK (
        NOT is_half_day
        OR (
            start_date = end_date
            AND half_day_session IN ('am', 'pm')
        )
    ),
    CONSTRAINT ck_leave_request_session CHECK (
        is_half_day
        OR half_day_session IS NULL
    ),
    CONSTRAINT ck_leave_request_days CHECK (leave_days > 0),
    CONSTRAINT ck_leave_request_decided CHECK (
        status NOT IN ('approved', 'rejected')
        OR (
            approved_by_user_id IS NOT NULL
            AND decided_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_leave_request_rejected CHECK (
        status <> 'rejected'
        OR decision_note IS NOT NULL
    ),
    CONSTRAINT ck_leave_request_cancelled CHECK (
        (status = 'cancelled') = (cancelled_at IS NOT NULL)
    ),
    CONSTRAINT ck_leave_request_substitute CHECK (
        substitute_staff_id <> staff_id
    ),
    CONSTRAINT ex_leave_request_overlap EXCLUDE USING gist (
        staff_id
        WITH
            =,
            leave_period
        WITH
            &&
    )
    WHERE (
            status IN ('pending', 'approved')
        )
);

COMMENT ON TABLE hr.leave_request IS 'Leave application of a staff member: type, dates, reason, cover arrangement and the pending → approved, rejected or cancelled decision. Approved requests consume hr.leave_balance.';

COMMENT ON COLUMN hr.leave_request.half_day_session IS 'am or pm for half-day leave (start_date = end_date).';

COMMENT ON COLUMN hr.leave_request.leave_days IS 'Working days requested: Monday to Friday between start_date and end_date, or 0.5 for a half day. Computed by trg_leave_request_workflow; campus holidays are deducted by the application.';

COMMENT ON COLUMN hr.leave_request.substitute_staff_id IS 'Colleague proposed to cover classes or duties; timetable substitutions are planned from it.';

COMMENT ON COLUMN hr.leave_request.file_id IS 'Supporting document (medical certificate, invitation letter).';

COMMENT ON COLUMN hr.leave_request.status IS 'pending → approved or rejected by the line manager or HR; pending or approved → cancelled by the applicant or HR. Cancelling an approved request gives the days back.';

COMMENT ON COLUMN hr.leave_request.approved_by_user_id IS 'User who approved or rejected the request; never the applicant (trg_leave_request_workflow).';

COMMENT ON COLUMN hr.leave_request.decision_note IS 'Approver comment; mandatory for rejections.';

COMMENT ON COLUMN hr.leave_request.leave_period IS 'Generated daterange; ex_leave_request_overlap forbids two live (pending or approved) requests of one staff member on the same day (API 409).';

CREATE INDEX ix_leave_request_staff_id ON hr.leave_request (staff_id, start_date DESC);

CREATE INDEX ix_leave_request_leave_type_code ON hr.leave_request (leave_type_code);

CREATE INDEX ix_leave_request_substitute_staff_id ON hr.leave_request (substitute_staff_id)
WHERE
    substitute_staff_id IS NOT NULL;

CREATE INDEX ix_leave_request_file_id ON hr.leave_request (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_leave_request_approved_by_user_id ON hr.leave_request (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;

CREATE INDEX ix_leave_request_pending ON hr.leave_request (applied_at)
WHERE
    status = 'pending';

CREATE INDEX ix_leave_request_on_date ON hr.leave_request USING gist (leave_period)
WHERE
    status = 'approved';

-- -----------------------------------------------------------------------------
-- salary_component — lookup: earnings and deductions that appear on payslips
-- -----------------------------------------------------------------------------
CREATE TABLE hr.salary_component (
    salary_component_code core.code PRIMARY KEY,
    name text NOT NULL,
    kind hr.salary_component_kind NOT NULL,
    description text,
    is_taxable boolean NOT NULL DEFAULT true,
    is_statutory boolean NOT NULL DEFAULT false,
    payslip_label varchar(40),
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid
);

COMMENT ON TABLE hr.salary_component IS 'Lookup of pay components: earnings (basic, allowances) and deductions (taxes, retirement, insurance).';

COMMENT ON COLUMN hr.salary_component.kind IS 'earning adds to gross pay; deduction is subtracted from gross pay.';

COMMENT ON COLUMN hr.salary_component.is_taxable IS 'For earnings: included in taxable gross. For deductions: pre-tax (false) or post-tax (true).';

COMMENT ON COLUMN hr.salary_component.is_statutory IS 'True for legally required items (income tax, social security, medicare) that staff cannot opt out of.';

COMMENT ON COLUMN hr.salary_component.payslip_label IS 'Short label printed on the payslip; defaults to name.';

-- -----------------------------------------------------------------------------
-- salary_structure — named pay template (grade) per campus
-- -----------------------------------------------------------------------------
CREATE TABLE hr.salary_structure (
    salary_structure_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid REFERENCES core.campus (campus_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    description text,
    pay_frequency varchar(10) NOT NULL DEFAULT 'monthly',
    effective_from date NOT NULL,
    effective_to date,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_salary_structure_campus_code UNIQUE NULLS NOT DISTINCT (campus_id, code),
    CONSTRAINT ck_salary_structure_frequency CHECK (
        pay_frequency IN ('monthly', 'biweekly')
    ),
    CONSTRAINT ck_salary_structure_dates CHECK (
        effective_to >= effective_from
    )
);

COMMENT ON TABLE hr.salary_structure IS 'Pay template (grade) listing which components a group of staff receives and how each is calculated; individual basic pay comes from staff_salary_assignment.';

COMMENT ON COLUMN hr.salary_structure.campus_id IS 'Campus the structure belongs to; NULL = organization-wide (administrative and support grades).';

COMMENT ON COLUMN hr.salary_structure.pay_frequency IS 'monthly or biweekly; all demo structures are monthly.';

COMMENT ON COLUMN hr.salary_structure.effective_to IS 'Last day the structure may be assigned; NULL = open-ended.';

CREATE INDEX ix_salary_structure_campus_id ON hr.salary_structure (campus_id)
WHERE
    campus_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- salary_structure_component — component lines of a structure
-- -----------------------------------------------------------------------------
CREATE TABLE hr.salary_structure_component (
    salary_structure_component_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    salary_structure_id uuid NOT NULL REFERENCES hr.salary_structure (salary_structure_id) ON DELETE CASCADE,
    salary_component_code core.code NOT NULL REFERENCES hr.salary_component (salary_component_code) ON UPDATE CASCADE,
    calculation_type varchar(20) NOT NULL,
    fixed_amount core.amount,
    percentage core.percentage,
    sort_order smallint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_salary_structure_component UNIQUE (
        salary_structure_id,
        salary_component_code
    ),
    CONSTRAINT ck_salary_structure_component_type CHECK (
        calculation_type IN (
            'basic',
            'fixed',
            'percent_of_basic',
            'percent_of_gross'
        )
    ),
    CONSTRAINT ck_salary_structure_component_value CHECK (
        CASE calculation_type
            WHEN 'basic' THEN fixed_amount IS NULL
            AND percentage IS NULL
            WHEN 'fixed' THEN fixed_amount IS NOT NULL
            AND percentage IS NULL
            ELSE fixed_amount IS NULL
            AND percentage IS NOT NULL
        END
    )
);

COMMENT ON TABLE hr.salary_structure_component IS 'One component of a salary structure and its calculation rule. Composition child of salary_structure.';

COMMENT ON COLUMN hr.salary_structure_component.calculation_type IS 'basic = the staff member''s basic_amount; fixed = fixed_amount per month; percent_of_basic or percent_of_gross = percentage of basic or of gross earnings.';

COMMENT ON COLUMN hr.salary_structure_component.fixed_amount IS 'Monthly amount for calculation_type fixed. SENSITIVE.';

COMMENT ON COLUMN hr.salary_structure_component.percentage IS 'Rate for the percent_of_basic and percent_of_gross calculation types.';

COMMENT ON COLUMN hr.salary_structure_component.sort_order IS 'Payslip order; earnings are evaluated before percent_of_gross deductions.';

CREATE INDEX ix_salary_structure_component_salary_component_code ON hr.salary_structure_component (salary_component_code);

-- -----------------------------------------------------------------------------
-- staff_salary_assignment — which structure and basic pay apply to a staff member, and when
-- -----------------------------------------------------------------------------
CREATE TABLE hr.staff_salary_assignment (
    staff_salary_assignment_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    salary_structure_id uuid NOT NULL REFERENCES hr.salary_structure (salary_structure_id),
    basic_amount core.amount NOT NULL,
    effective_from date NOT NULL,
    effective_to date,
    revision_reason text,
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    validity daterange GENERATED ALWAYS AS (
        daterange (
            effective_from,
            effective_to,
            '[]'
        )
    ) STORED,
    CONSTRAINT ck_staff_salary_assignment_dates CHECK (
        effective_to >= effective_from
    ),
    CONSTRAINT ck_staff_salary_assignment_basic CHECK (basic_amount > 0),
    CONSTRAINT ex_staff_salary_assignment_overlap EXCLUDE USING gist (
        staff_id
        WITH
            =,
            validity
        WITH
            &&
    )
);

COMMENT ON TABLE hr.staff_salary_assignment IS 'Pay history of a staff member: the salary structure and monthly basic pay valid over a date range. Exactly one assignment per staff and day (ex_staff_salary_assignment_overlap).';

COMMENT ON COLUMN hr.staff_salary_assignment.basic_amount IS 'Monthly basic pay; percent_of_basic components are computed from it. SENSITIVE.';

COMMENT ON COLUMN hr.staff_salary_assignment.effective_to IS 'Last day of validity; NULL = current assignment.';

COMMENT ON COLUMN hr.staff_salary_assignment.revision_reason IS 'Why pay changed: joining, annual increment, promotion, correction.';

COMMENT ON COLUMN hr.staff_salary_assignment.approved_by_user_id IS 'HR manager or director who approved the pay revision.';

COMMENT ON COLUMN hr.staff_salary_assignment.validity IS 'Generated daterange used by the overlap exclusion and by payroll to pick the assignment for a pay period.';

CREATE INDEX ix_staff_salary_assignment_salary_structure_id ON hr.staff_salary_assignment (salary_structure_id);

CREATE INDEX ix_staff_salary_assignment_approved_by_user_id ON hr.staff_salary_assignment (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- payroll_run — monthly payroll batch of a campus
-- -----------------------------------------------------------------------------
CREATE TABLE hr.payroll_run (
    payroll_run_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    run_code varchar(20) NOT NULL,
    period_start_on date NOT NULL,
    period_end_on date NOT NULL,
    pay_date date NOT NULL,
    working_days numeric(4, 1) NOT NULL,
    status hr.payroll_status NOT NULL DEFAULT 'draft',
    staff_count integer NOT NULL DEFAULT 0,
    gross_amount core.amount NOT NULL DEFAULT 0,
    deduction_amount core.amount NOT NULL DEFAULT 0,
    net_amount numeric(12, 2) GENERATED ALWAYS AS (
        gross_amount - deduction_amount
    ) STORED,
    processed_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    processed_at timestamptz,
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_at timestamptz,
    paid_at timestamptz,
    cancelled_at timestamptz,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_payroll_run_run_code UNIQUE (run_code),
    CONSTRAINT ck_payroll_run_period CHECK (
        period_end_on > period_start_on
    ),
    CONSTRAINT ck_payroll_run_pay_date CHECK (pay_date >= period_start_on),
    CONSTRAINT ck_payroll_run_working_days CHECK (working_days BETWEEN 0 AND 31),
    CONSTRAINT ck_payroll_run_processed CHECK (
        status IN ('draft', 'cancelled')
        OR processed_at IS NOT NULL
    ),
    CONSTRAINT ck_payroll_run_approved CHECK (
        status NOT IN ('approved', 'paid')
        OR (
            approved_by_user_id IS NOT NULL
            AND approved_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_payroll_run_paid CHECK (
        (status = 'paid') = (paid_at IS NOT NULL)
    ),
    CONSTRAINT ck_payroll_run_cancelled CHECK (
        (status = 'cancelled') = (cancelled_at IS NOT NULL)
    )
);

COMMENT ON TABLE hr.payroll_run IS 'Monthly payroll batch of one campus: draft → processed (payslips computed) → approved → paid, or cancelled. Totals are rolled up from hr.payslip by trigger.';

COMMENT ON COLUMN hr.payroll_run.run_code IS 'Human-readable code PR-<campus>-<yyyy>-<mm>, e.g. PR-GWN-2026-09.';

COMMENT ON COLUMN hr.payroll_run.working_days IS 'Working days in the pay period; payslip paid_days are measured against it.';

COMMENT ON COLUMN hr.payroll_run.status IS 'draft → processed → approved → paid; processed → draft to recompute; draft, processed or approved → cancelled. Payslips are locked from approval on (trg_payslip_lock).';

COMMENT ON COLUMN hr.payroll_run.staff_count IS 'Number of payslips in the run; maintained by trg_payslip_rollup.';

COMMENT ON COLUMN hr.payroll_run.gross_amount IS 'Sum of payslip gross_amount; maintained by trigger. SENSITIVE in staff-level reports only.';

COMMENT ON COLUMN hr.payroll_run.deduction_amount IS 'Sum of payslip deduction_amount; maintained by trigger.';

COMMENT ON COLUMN hr.payroll_run.net_amount IS 'Generated: gross_amount - deduction_amount, the total bank transfer.';

COMMENT ON COLUMN hr.payroll_run.approved_by_user_id IS 'Principal, director or HR manager who released the run for payment; must differ from processed_by_user_id (four-eyes rule).';

CREATE INDEX ix_payroll_run_campus_id ON hr.payroll_run (
    campus_id,
    period_start_on DESC
);

CREATE INDEX ix_payroll_run_processed_by_user_id ON hr.payroll_run (processed_by_user_id)
WHERE
    processed_by_user_id IS NOT NULL;

CREATE INDEX ix_payroll_run_approved_by_user_id ON hr.payroll_run (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;
-- One live run per campus and month.
CREATE UNIQUE INDEX uix_payroll_run_campus_period ON hr.payroll_run (campus_id, period_start_on)
WHERE
    status <> 'cancelled';

-- -----------------------------------------------------------------------------
-- payslip — pay statement of one staff member in a payroll run
-- -----------------------------------------------------------------------------
CREATE TABLE hr.payslip (
    payslip_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    payroll_run_id uuid NOT NULL REFERENCES hr.payroll_run (payroll_run_id),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    staff_salary_assignment_id uuid REFERENCES hr.staff_salary_assignment (staff_salary_assignment_id),
    payslip_no varchar(30) NOT NULL,
    paid_days numeric(4, 1) NOT NULL,
    unpaid_leave_days numeric(4, 1) NOT NULL DEFAULT 0,
    gross_amount core.amount NOT NULL DEFAULT 0,
    deduction_amount core.amount NOT NULL DEFAULT 0,
    net_amount numeric(12, 2) GENERATED ALWAYS AS (
        gross_amount - deduction_amount
    ) STORED,
    payment_reference varchar(40),
    file_id uuid REFERENCES docs.file (file_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_payslip_payslip_no UNIQUE (payslip_no),
    CONSTRAINT uq_payslip_run_staff UNIQUE (payroll_run_id, staff_id),
    CONSTRAINT ck_payslip_days CHECK (
        paid_days >= 0
        AND unpaid_leave_days >= 0
    ),
    CONSTRAINT ck_payslip_net CHECK (
        deduction_amount <= gross_amount
    )
);

COMMENT ON TABLE hr.payslip IS 'Pay statement of one staff member in a payroll run: paid days, gross, deductions and net pay with the generated PDF. Totals are rolled up from hr.payslip_line. SENSITIVE.';

COMMENT ON COLUMN hr.payslip.staff_salary_assignment_id IS 'Salary assignment the payslip was computed from (snapshot of structure and basic pay).';

COMMENT ON COLUMN hr.payslip.payslip_no IS 'Unique number PS-<yyyy>-<mm>-<employee_no>.';

COMMENT ON COLUMN hr.payslip.paid_days IS 'Days paid in the period = run working_days minus unpaid_leave_days.';

COMMENT ON COLUMN hr.payslip.unpaid_leave_days IS 'Approved leave without pay in the period (leave types with is_paid = false).';

COMMENT ON COLUMN hr.payslip.gross_amount IS 'Sum of earning lines; maintained by trg_payslip_line_rollup. SENSITIVE.';

COMMENT ON COLUMN hr.payslip.deduction_amount IS 'Sum of deduction lines; maintained by trigger. SENSITIVE.';

COMMENT ON COLUMN hr.payslip.net_amount IS 'Generated: gross_amount - deduction_amount, the amount transferred to the bank account. SENSITIVE.';

COMMENT ON COLUMN hr.payslip.payment_reference IS 'Bank transfer reference, filled when the run is paid.';

COMMENT ON COLUMN hr.payslip.file_id IS 'Generated payslip PDF (docs.file); may be attached after approval.';

CREATE INDEX ix_payslip_staff_id ON hr.payslip (staff_id);

CREATE INDEX ix_payslip_staff_salary_assignment_id ON hr.payslip (staff_salary_assignment_id)
WHERE
    staff_salary_assignment_id IS NOT NULL;

CREATE INDEX ix_payslip_file_id ON hr.payslip (file_id)
WHERE
    file_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- payslip_line — earning or deduction line of a payslip
-- -----------------------------------------------------------------------------
CREATE TABLE hr.payslip_line (
    payslip_line_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    payslip_id uuid NOT NULL REFERENCES hr.payslip (payslip_id) ON DELETE CASCADE,
    salary_component_code core.code NOT NULL REFERENCES hr.salary_component (salary_component_code) ON UPDATE CASCADE,
    kind hr.salary_component_kind NOT NULL,
    amount core.amount NOT NULL,
    calculation_note text,
    sort_order smallint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_payslip_line_component UNIQUE (
        payslip_id,
        salary_component_code
    )
);

COMMENT ON TABLE hr.payslip_line IS 'One earning or deduction on a payslip. Composition child of payslip.';

COMMENT ON COLUMN hr.payslip_line.kind IS 'Copied from salary_component.kind on insert (trg_payslip_line_guard) so history survives lookup changes.';

COMMENT ON COLUMN hr.payslip_line.amount IS 'Line amount, always positive; kind decides whether it adds or subtracts. SENSITIVE.';

COMMENT ON COLUMN hr.payslip_line.calculation_note IS 'How the amount was derived, e.g. 15% of basic 4200.00.';

CREATE INDEX ix_payslip_line_salary_component_code ON hr.payslip_line (salary_component_code);

-- -----------------------------------------------------------------------------
-- Business rule: staff defaults
-- -----------------------------------------------------------------------------
CREATE FUNCTION hr.tg_staff_defaults() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.staff_category IS NULL OR (TG_OP = 'UPDATE' AND NEW.designation_code IS DISTINCT FROM OLD.designation_code
                                      AND NEW.staff_category IS NOT DISTINCT FROM OLD.staff_category) THEN
        SELECT d.staff_category INTO NEW.staff_category
        FROM hr.designation d
        WHERE d.designation_code = NEW.designation_code;
    END IF;
    IF NEW.staff_category <> 'teaching' THEN
        NEW.max_weekly_periods := NULL;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION hr.tg_staff_defaults () IS 'BEFORE INSERT/UPDATE on staff: takes staff_category from the designation when not given (or when the designation changes) and clears max_weekly_periods for non-teaching staff.';

CREATE TRIGGER trg_staff_defaults
    BEFORE INSERT OR UPDATE OF designation_code, staff_category, max_weekly_periods ON hr.staff
    FOR EACH ROW EXECUTE FUNCTION hr.tg_staff_defaults();

-- -----------------------------------------------------------------------------
-- Business rule: leave request workflow, eligibility and balance check
-- -----------------------------------------------------------------------------
CREATE FUNCTION hr.tg_leave_request_workflow() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_type      hr.leave_type%ROWTYPE;
    v_staff     hr.staff%ROWTYPE;
    v_gender    core.code;
    v_available numeric;
BEGIN
    SELECT * INTO v_type FROM hr.leave_type WHERE leave_type_code = NEW.leave_type_code;
    SELECT * INTO v_staff FROM hr.staff WHERE staff_id = NEW.staff_id;

    IF TG_OP = 'UPDATE' AND OLD.status IN ('rejected', 'cancelled') THEN
        RAISE EXCEPTION 'Leave request % is closed (%)', OLD.leave_request_id, OLD.status
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.status = 'approved' AND NEW.status NOT IN ('approved', 'cancelled') THEN
        RAISE EXCEPTION 'An approved leave request can only be cancelled'
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.status = 'approved'
       AND (NEW.start_date, NEW.end_date, NEW.is_half_day, NEW.leave_type_code)
           IS DISTINCT FROM (OLD.start_date, OLD.end_date, OLD.is_half_day, OLD.leave_type_code) THEN
        RAISE EXCEPTION 'Dates and type of an approved leave request cannot change; cancel and re-apply'
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;

    -- Eligibility (new or re-dated requests)
    IF TG_OP = 'INSERT' OR NEW.leave_type_code IS DISTINCT FROM OLD.leave_type_code THEN
        IF NOT v_type.is_active THEN
            RAISE EXCEPTION 'Leave type % is inactive', NEW.leave_type_code USING ERRCODE = 'check_violation';
        END IF;
        IF v_type.applicable_category IS NOT NULL AND v_type.applicable_category <> v_staff.staff_category THEN
            RAISE EXCEPTION 'Leave type % is only available to % staff', NEW.leave_type_code, v_type.applicable_category
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_type.applicable_gender_code IS NOT NULL THEN
            SELECT p.gender_code INTO v_gender FROM people.person p WHERE p.person_id = v_staff.person_id;
            IF v_gender IS DISTINCT FROM v_type.applicable_gender_code THEN
                RAISE EXCEPTION 'Leave type % is not applicable to this staff member', NEW.leave_type_code
                    USING ERRCODE = 'check_violation';
            END IF;
        END IF;
        IF NEW.is_half_day AND NOT v_type.allows_half_day THEN
            RAISE EXCEPTION 'Leave type % cannot be taken as a half day', NEW.leave_type_code
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    -- Working days: Monday to Friday in the range, 0.5 for a half day.
    IF TG_OP = 'INSERT' OR (NEW.start_date, NEW.end_date, NEW.is_half_day)
                           IS DISTINCT FROM (OLD.start_date, OLD.end_date, OLD.is_half_day) THEN
        IF NEW.is_half_day THEN
            NEW.leave_days := 0.5;
        ELSE
            SELECT count(*) INTO NEW.leave_days
            FROM generate_series(NEW.start_date, NEW.end_date, interval '1 day') AS d(day)
            WHERE extract(isodow FROM d.day) < 6;
        END IF;
        IF NEW.leave_days = 0 THEN
            RAISE EXCEPTION 'The requested period contains no working days' USING ERRCODE = 'check_violation',
                CONSTRAINT = 'ck_leave_request_days';
        END IF;
        IF v_type.max_consecutive_days IS NOT NULL AND NEW.leave_days > v_type.max_consecutive_days THEN
            RAISE EXCEPTION 'Leave type % allows at most % consecutive working days', NEW.leave_type_code, v_type.max_consecutive_days
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    -- Decision stamps and four-eyes rule
    IF NEW.status IN ('approved', 'rejected') AND (TG_OP = 'INSERT' OR OLD.status = 'pending') THEN
        NEW.decided_at := coalesce(NEW.decided_at, now());
        NEW.approved_by_user_id := coalesce(NEW.approved_by_user_id, core.fn_current_user_id());
        IF EXISTS (SELECT 1 FROM iam.app_user u
                   WHERE u.app_user_id = NEW.approved_by_user_id AND u.person_id = v_staff.person_id) THEN
            RAISE EXCEPTION 'Staff cannot decide their own leave request' USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    IF NEW.status = 'cancelled' AND (TG_OP = 'INSERT' OR OLD.status <> 'cancelled') THEN
        NEW.cancelled_at := coalesce(NEW.cancelled_at, now());
    END IF;

    -- Balance check on approval
    IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status <> 'approved') AND v_type.is_balance_tracked THEN
        SELECT b.available_days INTO v_available
        FROM hr.leave_balance b
        WHERE b.staff_id = NEW.staff_id
          AND b.leave_type_code = NEW.leave_type_code
          AND NEW.start_date BETWEEN b.period_start_on AND b.period_end_on;
        IF v_available IS NULL THEN
            RAISE EXCEPTION 'No % leave balance covers %', NEW.leave_type_code, NEW.start_date
                USING ERRCODE = 'check_violation', CONSTRAINT = 'ck_leave_balance_not_overdrawn';
        END IF;
        IF v_available < NEW.leave_days THEN
            RAISE EXCEPTION 'Insufficient % leave balance: % day(s) available, % requested',
                NEW.leave_type_code, v_available, NEW.leave_days
                USING ERRCODE = 'check_violation', CONSTRAINT = 'ck_leave_balance_not_overdrawn';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION hr.tg_leave_request_workflow () IS 'BEFORE INSERT/UPDATE on leave_request: enforces the status workflow, type eligibility (category, gender, half day), computes leave_days, limits consecutive days, stamps the decision, blocks self-approval and checks the leave balance on approval.';

CREATE TRIGGER trg_leave_request_workflow
    BEFORE INSERT OR UPDATE ON hr.leave_request
    FOR EACH ROW EXECUTE FUNCTION hr.tg_leave_request_workflow();

-- -----------------------------------------------------------------------------
-- Cross-row rule: approved leave consumes the balance, cancellation restores it
-- -----------------------------------------------------------------------------
CREATE FUNCTION hr.tg_leave_request_balance() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status = 'approved' AND NEW.status <> 'approved' THEN
        UPDATE hr.leave_balance b
           SET used_days = b.used_days - OLD.leave_days
         WHERE b.staff_id = OLD.staff_id
           AND b.leave_type_code = OLD.leave_type_code
           AND OLD.start_date BETWEEN b.period_start_on AND b.period_end_on;
    END IF;
    IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status <> 'approved') THEN
        UPDATE hr.leave_balance b
           SET used_days = b.used_days + NEW.leave_days
         WHERE b.staff_id = NEW.staff_id
           AND b.leave_type_code = NEW.leave_type_code
           AND NEW.start_date BETWEEN b.period_start_on AND b.period_end_on;
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION hr.tg_leave_request_balance () IS 'AFTER INSERT/UPDATE OF status on leave_request: adds approved leave_days to hr.leave_balance.used_days and gives them back when an approved request is cancelled.';

CREATE TRIGGER trg_leave_request_balance
    AFTER INSERT OR UPDATE OF status ON hr.leave_request
    FOR EACH ROW EXECUTE FUNCTION hr.tg_leave_request_balance();

-- -----------------------------------------------------------------------------
-- Business rule: payroll run workflow
-- -----------------------------------------------------------------------------
CREATE FUNCTION hr.tg_payroll_run_workflow() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NOT ((OLD.status = 'draft'     AND NEW.status IN ('processed', 'cancelled'))
             OR (OLD.status = 'processed' AND NEW.status IN ('draft', 'approved', 'cancelled'))
             OR (OLD.status = 'approved'  AND NEW.status IN ('paid', 'cancelled'))) THEN
            RAISE EXCEPTION 'Payroll run % cannot move from % to %', OLD.run_code, OLD.status, NEW.status
                USING ERRCODE = 'integrity_constraint_violation';
        END IF;
        IF NEW.status = 'processed' THEN
            IF NEW.staff_count = 0 THEN
                RAISE EXCEPTION 'Payroll run % has no payslips to process', OLD.run_code USING ERRCODE = 'check_violation';
            END IF;
            NEW.processed_at := coalesce(NEW.processed_at, now());
            NEW.processed_by_user_id := coalesce(NEW.processed_by_user_id, core.fn_current_user_id());
        ELSIF NEW.status = 'draft' THEN
            NEW.processed_at := NULL;
            NEW.processed_by_user_id := NULL;
        ELSIF NEW.status = 'approved' THEN
            NEW.approved_at := coalesce(NEW.approved_at, now());
            NEW.approved_by_user_id := coalesce(NEW.approved_by_user_id, core.fn_current_user_id());
            IF NEW.approved_by_user_id = NEW.processed_by_user_id THEN
                RAISE EXCEPTION 'Payroll run % must be approved by someone other than the processor', OLD.run_code
                    USING ERRCODE = 'check_violation';
            END IF;
        ELSIF NEW.status = 'paid' THEN
            NEW.paid_at := coalesce(NEW.paid_at, now());
        ELSIF NEW.status = 'cancelled' THEN
            NEW.cancelled_at := coalesce(NEW.cancelled_at, now());
        END IF;
    ELSIF OLD.status IN ('approved', 'paid', 'cancelled')
          AND (NEW.period_start_on, NEW.period_end_on, NEW.campus_id, NEW.working_days)
              IS DISTINCT FROM (OLD.period_start_on, OLD.period_end_on, OLD.campus_id, OLD.working_days) THEN
        RAISE EXCEPTION 'Payroll run % is locked (%)', OLD.run_code, OLD.status
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION hr.tg_payroll_run_workflow () IS 'BEFORE UPDATE on payroll_run: allows draft → processed → approved → paid (processed → draft, and cancellation before payment), requires payslips before processing, stamps actors and times, enforces the four-eyes rule and locks period data once approved.';

CREATE TRIGGER trg_payroll_run_workflow
    BEFORE UPDATE ON hr.payroll_run
    FOR EACH ROW EXECUTE FUNCTION hr.tg_payroll_run_workflow();

-- -----------------------------------------------------------------------------
-- Business rule: payslips and lines are frozen once the run is approved
-- -----------------------------------------------------------------------------
CREATE FUNCTION hr.tg_payslip_lock() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_status hr.payroll_status;
BEGIN
    SELECT r.status INTO v_status
    FROM hr.payroll_run r
    WHERE r.payroll_run_id = CASE WHEN TG_OP = 'DELETE' THEN OLD.payroll_run_id ELSE NEW.payroll_run_id END;
    IF v_status IN ('approved', 'paid', 'cancelled') THEN
        -- After approval only the PDF and the bank reference may be filled in.
        IF TG_OP = 'UPDATE'
           AND (NEW.payroll_run_id, NEW.staff_id, NEW.paid_days, NEW.unpaid_leave_days, NEW.gross_amount, NEW.deduction_amount)
               IS NOT DISTINCT FROM (OLD.payroll_run_id, OLD.staff_id, OLD.paid_days, OLD.unpaid_leave_days, OLD.gross_amount, OLD.deduction_amount) THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Payroll run is % and its payslips are locked', v_status
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

COMMENT ON FUNCTION hr.tg_payslip_lock () IS 'BEFORE INSERT/UPDATE/DELETE on payslip: blocks changes once the payroll run is approved, paid or cancelled, except attaching the PDF and the bank reference.';

CREATE TRIGGER trg_payslip_lock
    BEFORE INSERT OR UPDATE OR DELETE ON hr.payslip
    FOR EACH ROW EXECUTE FUNCTION hr.tg_payslip_lock();

CREATE FUNCTION hr.tg_payslip_line_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_status hr.payroll_status;
BEGIN
    SELECT r.status INTO v_status
    FROM hr.payslip ps
    JOIN hr.payroll_run r ON r.payroll_run_id = ps.payroll_run_id
    WHERE ps.payslip_id = CASE WHEN TG_OP = 'DELETE' THEN OLD.payslip_id ELSE NEW.payslip_id END;
    IF v_status IN ('approved', 'paid', 'cancelled') THEN
        RAISE EXCEPTION 'Payroll run is % and its payslip lines are locked', v_status
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    SELECT c.kind INTO NEW.kind
    FROM hr.salary_component c
    WHERE c.salary_component_code = NEW.salary_component_code;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION hr.tg_payslip_line_guard () IS 'BEFORE INSERT/UPDATE/DELETE on payslip_line: blocks changes once the payroll run is approved, paid or cancelled and copies salary_component.kind onto the line.';

CREATE TRIGGER trg_payslip_line_guard
    BEFORE INSERT OR UPDATE OR DELETE ON hr.payslip_line
    FOR EACH ROW EXECUTE FUNCTION hr.tg_payslip_line_guard();

-- -----------------------------------------------------------------------------
-- Cross-row rule: payslip totals from lines, run totals from payslips
-- -----------------------------------------------------------------------------
CREATE FUNCTION hr.tg_payslip_line_rollup() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_payslip_id uuid;
BEGIN
    FOR v_payslip_id IN
        SELECT DISTINCT x FROM unnest(ARRAY[
            CASE WHEN TG_OP <> 'INSERT' THEN OLD.payslip_id END,
            CASE WHEN TG_OP <> 'DELETE' THEN NEW.payslip_id END]) AS t(x)
        WHERE x IS NOT NULL
    LOOP
        UPDATE hr.payslip ps
           SET gross_amount     = coalesce(t.gross, 0),
               deduction_amount = coalesce(t.deduction, 0)
          FROM (SELECT sum(l.amount) FILTER (WHERE l.kind = 'earning')   AS gross,
                       sum(l.amount) FILTER (WHERE l.kind = 'deduction') AS deduction
                FROM hr.payslip_line l
                WHERE l.payslip_id = v_payslip_id) t
         WHERE ps.payslip_id = v_payslip_id;
    END LOOP;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION hr.tg_payslip_line_rollup () IS 'AFTER INSERT/UPDATE/DELETE on payslip_line: recomputes payslip gross_amount and deduction_amount.';

CREATE TRIGGER trg_payslip_line_rollup
    AFTER INSERT OR UPDATE OR DELETE ON hr.payslip_line
    FOR EACH ROW EXECUTE FUNCTION hr.tg_payslip_line_rollup();

CREATE FUNCTION hr.tg_payslip_rollup() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_run_id uuid;
BEGIN
    FOR v_run_id IN
        SELECT DISTINCT x FROM unnest(ARRAY[
            CASE WHEN TG_OP <> 'INSERT' THEN OLD.payroll_run_id END,
            CASE WHEN TG_OP <> 'DELETE' THEN NEW.payroll_run_id END]) AS t(x)
        WHERE x IS NOT NULL
    LOOP
        UPDATE hr.payroll_run r
           SET staff_count      = t.n,
               gross_amount     = t.gross,
               deduction_amount = t.deduction
          FROM (SELECT count(*)::int AS n,
                       coalesce(sum(ps.gross_amount), 0)     AS gross,
                       coalesce(sum(ps.deduction_amount), 0) AS deduction
                FROM hr.payslip ps
                WHERE ps.payroll_run_id = v_run_id) t
         WHERE r.payroll_run_id = v_run_id
           AND (r.staff_count, r.gross_amount, r.deduction_amount) IS DISTINCT FROM (t.n, t.gross, t.deduction);
    END LOOP;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION hr.tg_payslip_rollup () IS 'AFTER INSERT/UPDATE/DELETE on payslip: recomputes payroll_run staff_count, gross_amount and deduction_amount.';

CREATE TRIGGER trg_payslip_rollup
    AFTER INSERT OR DELETE OR UPDATE OF payroll_run_id, gross_amount, deduction_amount ON hr.payslip
    FOR EACH ROW EXECUTE FUNCTION hr.tg_payslip_rollup();

-- =============================================================================
-- 15 · academic — configurable academic structure for K-12 and higher education
-- Module doc: docs/modules/15-academic.md
-- Depends on: core (campus, room, department), hr (staff).
-- Referenced by admission, sis, timetable, attendance, exam, lms, finance and later modules.
-- Shared ENUMs used: academic.term_kind, academic.program_level,
-- academic.grading_type, academic.course_type (02_types.sql).
-- One model serves both school types:
--   K-12 (North)       program = school stage (Primary, Middle), grade_level =
--                      Grade 1…8, section = homeroom class (7-B) with a class
--                      teacher, course = subject (MATH7) without credits,
--                      offering = subject taught to one section for the year.
--   Higher-ed (City)   program = degree (BSc CS), grade_level = semester,
--                      section = cohort (CS-2025), term = semester, course =
--                      credit-bearing unit (CS201, 4 credits), offering =
--                      course run in one semester, open for registration.
-- Overlaps are prevented with btree_gist exclusion constraints on stored
-- generated ranges (docs/01-conventions.md §5, §7.4).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs
-- -----------------------------------------------------------------------------
CREATE TYPE academic.offering_status AS ENUM ('planned', 'open', 'closed', 'completed', 'cancelled');

COMMENT ON TYPE academic.offering_status IS 'Course offering lifecycle: planned (being set up) → open (running, accepts registrations inside the term registration window) → closed (running, no new registrations) → completed (results final), or cancelled.';

-- -----------------------------------------------------------------------------
-- academic_year — the organization-wide school or college year
-- -----------------------------------------------------------------------------
CREATE TABLE academic.academic_year (
    academic_year_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    name varchar(20) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    span daterange GENERATED ALWAYS AS (
        daterange (start_date, end_date, '[]')
    ) STORED,
    is_current boolean NOT NULL DEFAULT false,
    closed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_academic_year_name UNIQUE (name),
    CONSTRAINT ck_academic_year_dates CHECK (end_date > start_date),
    CONSTRAINT ck_academic_year_length CHECK (
        end_date - start_date BETWEEN 180 AND 400
    ),
    CONSTRAINT ck_academic_year_current_open CHECK (
        NOT (
            is_current
            AND closed_at IS NOT NULL
        )
    ),
    CONSTRAINT ex_academic_year_overlap EXCLUDE USING gist (
        span
        WITH
            &&
    )
);

COMMENT ON TABLE academic.academic_year IS 'Organization-wide academic year (e.g. 2026-27). Every campus shares the year; terms, sections, offerings, enrollments, exams and fee structures hang off it. Years never overlap.';

COMMENT ON COLUMN academic.academic_year.name IS 'Display label, conventionally YYYY-YY (2026-27).';

COMMENT ON COLUMN academic.academic_year.span IS 'Generated: daterange(start_date, end_date, ''[]''); used by ex_academic_year_overlap and by the term and holiday date checks.';

COMMENT ON COLUMN academic.academic_year.is_current IS 'True for exactly one year (uix_academic_year_current): the default year of every screen and API filter.';

COMMENT ON COLUMN academic.academic_year.closed_at IS 'When the year was closed after promotions and final results; closed years are read-only for marks and attendance (enforced by the application). A closed year cannot be current.';

CREATE UNIQUE INDEX uix_academic_year_current ON academic.academic_year (is_current)
WHERE
    is_current;

-- -----------------------------------------------------------------------------
-- grading_scheme — pluggable grading: percentage and letter, GPA, CGPA, pass/fail
-- -----------------------------------------------------------------------------
CREATE TABLE academic.grading_scheme (
    grading_scheme_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    grading_type academic.grading_type NOT NULL,
    pass_percentage core.percentage NOT NULL DEFAULT 40,
    max_grade_point numeric(4, 2),
    description text,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_grading_scheme_code UNIQUE (code),
    CONSTRAINT ck_grading_scheme_max_grade_point CHECK (
        max_grade_point > 0
        AND max_grade_point <= 10
    ),
    CONSTRAINT ck_grading_scheme_gpa_scale CHECK (
        grading_type <> 'gpa'
        OR max_grade_point IS NOT NULL
    )
);

COMMENT ON TABLE academic.grading_scheme IS 'A grading scheme that turns a percentage into a grade: K-12 percentage and letter, 4.0 GPA, 10-point CGPA or pass/fail. Programs pick a default; a course offering may override it.';

COMMENT ON COLUMN academic.grading_scheme.grading_type IS 'Shared ENUM academic.grading_type: marks (percentage only), letter, gpa (grade points averaged by credits) or pass_fail.';

COMMENT ON COLUMN academic.grading_scheme.pass_percentage IS 'Minimum percentage that passes a course or subject under this scheme.';

COMMENT ON COLUMN academic.grading_scheme.max_grade_point IS 'Top of the scheme''s native point scale (4.00 or 10.00); NULL when the scheme has no point scale. Required for gpa schemes.';

-- -----------------------------------------------------------------------------
-- grading_scheme_band — percentage band → grade label and grade point
-- -----------------------------------------------------------------------------
CREATE TABLE academic.grading_scheme_band (
    grading_scheme_band_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    grading_scheme_id uuid NOT NULL REFERENCES academic.grading_scheme (grading_scheme_id) ON DELETE CASCADE,
    grade_label varchar(5) NOT NULL,
    descriptor text,
    min_percentage core.percentage NOT NULL,
    max_percentage core.percentage NOT NULL,
    percentage_range numrange GENERATED ALWAYS AS (
        numrange (
            min_percentage,
            max_percentage,
            '[]'
        )
    ) STORED,
    grade_point numeric(3, 2) NOT NULL DEFAULT 0,
    scale_grade_point numeric(4, 2),
    is_passing boolean NOT NULL DEFAULT true,
    sort_order smallint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_grading_scheme_band_label UNIQUE (
        grading_scheme_id,
        grade_label
    ),
    CONSTRAINT ck_grading_scheme_band_range CHECK (
        max_percentage >= min_percentage
    ),
    CONSTRAINT ck_grading_scheme_band_grade_point CHECK (grade_point BETWEEN 0 AND 4),
    CONSTRAINT ck_grading_scheme_band_scale_point CHECK (
        scale_grade_point BETWEEN 0 AND 10
    ),
    CONSTRAINT ex_grading_scheme_band_overlap EXCLUDE USING gist (
        grading_scheme_id
        WITH
            =,
            percentage_range
        WITH
            &&
    )
);

COMMENT ON TABLE academic.grading_scheme_band IS 'One grade band of a grading scheme: percentage range, grade label (A+, B, O …), normalized 0-4 grade point and the scheme''s native point. Bands of a scheme never overlap.';

COMMENT ON COLUMN academic.grading_scheme_band.grade_label IS 'Grade printed on transcripts and report cards (A+, A-, B, O, P, F …).';

COMMENT ON COLUMN academic.grading_scheme_band.descriptor IS 'Optional wording for report cards (Outstanding, Very good, Needs improvement).';

COMMENT ON COLUMN academic.grading_scheme_band.min_percentage IS 'Lowest percentage of the band, inclusive.';

COMMENT ON COLUMN academic.grading_scheme_band.max_percentage IS 'Highest percentage of the band, inclusive (bands are written as 80.00-89.99, 90.00-100.00).';

COMMENT ON COLUMN academic.grading_scheme_band.percentage_range IS 'Generated: numrange(min_percentage, max_percentage, ''[]''); used by ex_grading_scheme_band_overlap.';

COMMENT ON COLUMN academic.grading_scheme_band.grade_point IS 'Grade point on the normalized 0-4 scale, numeric(3,2). exam computes GPA as the credit-weighted average of this value; partner eligibility (min CGPA) reads it too.';

COMMENT ON COLUMN academic.grading_scheme_band.scale_grade_point IS 'Grade point on the scheme''s native scale (e.g. 9.00 on the 10-point CGPA scale); NULL for schemes without a point scale. Never above grading_scheme.max_grade_point (trg_grading_scheme_band_check).';

COMMENT ON COLUMN academic.grading_scheme_band.is_passing IS 'False for failing bands (F); a failing band in a credit course earns no credits.';

CREATE INDEX ix_grading_scheme_band_grading_scheme_id ON academic.grading_scheme_band (grading_scheme_id, sort_order);

-- -----------------------------------------------------------------------------
-- term — subdivision of an academic year per campus (term, semester, quarter …)
-- -----------------------------------------------------------------------------
CREATE TABLE academic.term (
    term_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    campus_id uuid REFERENCES core.campus (campus_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    kind academic.term_kind NOT NULL DEFAULT 'term',
    sequence_no smallint NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    span daterange GENERATED ALWAYS AS (
        daterange (start_date, end_date, '[]')
    ) STORED,
    registration_opens_on date,
    registration_closes_on date,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_term_code UNIQUE (code),
    CONSTRAINT uq_term_term_id_academic_year_id UNIQUE (term_id, academic_year_id),
    CONSTRAINT uq_term_sequence UNIQUE NULLS NOT DISTINCT (
        academic_year_id,
        campus_id,
        sequence_no
    ),
    CONSTRAINT ck_term_dates CHECK (end_date > start_date),
    CONSTRAINT ck_term_sequence_no CHECK (sequence_no BETWEEN 1 AND 12),
    CONSTRAINT ck_term_registration_window CHECK (
        num_nonnulls (
            registration_opens_on,
            registration_closes_on
        ) IN (0, 2)
    ),
    CONSTRAINT ck_term_registration_dates CHECK (
        registration_closes_on >= registration_opens_on
        AND registration_closes_on <= end_date
    ),
    CONSTRAINT ex_term_overlap EXCLUDE USING gist (
        academic_year_id
        WITH
            =,
            campus_id
        WITH
            =,
            span
        WITH
            &&
    )
);

COMMENT ON TABLE academic.term IS 'A teaching period inside an academic year: K-12 terms on North, semesters on City. Campus-specific (NULL = all campuses). Terms of one campus and year never overlap and lie inside the year (trg_term_within_year).';

COMMENT ON COLUMN academic.term.campus_id IS 'Campus that follows this term calendar; NULL = organization-wide term shared by all campuses.';

COMMENT ON COLUMN academic.term.code IS 'Short unique code used in offering codes and reports (GWN-T1-26, GWC-FA26).';

COMMENT ON COLUMN academic.term.kind IS 'Shared ENUM academic.term_kind: term, semester, trimester, quarter or annual. Display wording only; the model is the same for all kinds.';

COMMENT ON COLUMN academic.term.sequence_no IS 'Order of the term inside the year for its campus (1 = first term or fall semester).';

COMMENT ON COLUMN academic.term.span IS 'Generated: daterange(start_date, end_date, ''[]''); used by ex_term_overlap.';

COMMENT ON COLUMN academic.term.registration_opens_on IS 'First day students may register for course offerings of this term (higher-ed); NULL for K-12 terms without self-registration. May fall before the term starts.';

COMMENT ON COLUMN academic.term.registration_closes_on IS 'Last day of registration and add-drop; set together with registration_opens_on.';

CREATE INDEX ix_term_academic_year_id ON academic.term (academic_year_id);

CREATE INDEX ix_term_campus_id ON academic.term (campus_id)
WHERE
    campus_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- holiday — non-instructional days of the academic calendar
-- -----------------------------------------------------------------------------
CREATE TABLE academic.holiday (
    holiday_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    campus_id uuid REFERENCES core.campus (campus_id),
    name text NOT NULL,
    holiday_kind varchar(20) NOT NULL DEFAULT 'public_holiday',
    start_date date NOT NULL,
    end_date date NOT NULL,
    is_staff_working_day boolean NOT NULL DEFAULT false,
    description text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_holiday_campus_name_start UNIQUE NULLS NOT DISTINCT (
        academic_year_id,
        campus_id,
        name,
        start_date
    ),
    CONSTRAINT ck_holiday_dates CHECK (end_date >= start_date),
    CONSTRAINT ck_holiday_kind CHECK (
        holiday_kind IN (
            'public_holiday',
            'school_holiday',
            'vacation',
            'exam_break',
            'staff_development'
        )
    )
);

COMMENT ON TABLE academic.holiday IS 'Non-instructional days (public holidays, breaks, vacations, staff development days) per academic year and campus. Attendance skips these days; timetable and events show them on the calendar.';

COMMENT ON COLUMN academic.holiday.campus_id IS 'Campus the holiday applies to; NULL = every campus.';

COMMENT ON COLUMN academic.holiday.holiday_kind IS 'public_holiday, school_holiday, vacation, exam_break or staff_development.';

COMMENT ON COLUMN academic.holiday.is_staff_working_day IS 'True when only students are off (staff development, exam break); staff attendance is still taken.';

CREATE INDEX ix_holiday_academic_year_id ON academic.holiday (academic_year_id, start_date);

CREATE INDEX ix_holiday_campus_id ON academic.holiday (campus_id)
WHERE
    campus_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- program — school stage (K-12) or degree program (higher-ed)
-- -----------------------------------------------------------------------------
CREATE TABLE academic.program (
    program_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    department_id uuid REFERENCES core.department (department_id),
    grading_scheme_id uuid NOT NULL REFERENCES academic.grading_scheme (grading_scheme_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    level academic.program_level NOT NULL,
    is_credit_based boolean NOT NULL DEFAULT false,
    award_title text,
    duration_terms smallint,
    total_credits_required numeric(5, 1),
    min_credits_per_term numeric(4, 1),
    max_credits_per_term numeric(4, 1),
    description text,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT uq_program_code UNIQUE (code),
    CONSTRAINT ck_program_duration CHECK (
        duration_terms BETWEEN 1 AND 30
    ),
    CONSTRAINT ck_program_credits CHECK (
        is_credit_based
        OR num_nonnulls (
            total_credits_required,
            min_credits_per_term,
            max_credits_per_term
        ) = 0
    ),
    CONSTRAINT ck_program_credit_total CHECK (total_credits_required > 0),
    CONSTRAINT ck_program_credit_limits CHECK (
        min_credits_per_term >= 0
        AND max_credits_per_term > 0
        AND max_credits_per_term >= min_credits_per_term
    )
);

COMMENT ON TABLE academic.program IS 'What a student enrols in: a K-12 school stage (Primary, Middle) or a degree program (BSc Computer Science). Owns the grade levels (grades or semesters), the curriculum (program_course) and the default grading scheme. Soft-deleted master data.';

COMMENT ON COLUMN academic.program.campus_id IS 'Campus that runs the program.';

COMMENT ON COLUMN academic.program.department_id IS 'Owning academic department (higher-ed degrees); NULL for K-12 school stages run by the campus as a whole.';

COMMENT ON COLUMN academic.program.grading_scheme_id IS 'Default grading scheme of every offering taught to this program; course_offering.grading_scheme_id may override it.';

COMMENT ON COLUMN academic.program.level IS 'Shared ENUM academic.program_level (primary, middle … undergraduate, postgraduate); drives K-12 or higher-ed screens.';

COMMENT ON COLUMN academic.program.is_credit_based IS 'True for credit-based programs: courses carry credits, students register per term, GPA is credit-weighted. False = K-12 style (fixed subjects per section).';

COMMENT ON COLUMN academic.program.award_title IS 'Degree or certificate awarded on completion (Bachelor of Science in Computer Science).';

COMMENT ON COLUMN academic.program.duration_terms IS 'Nominal length in terms or semesters (BSc = 8 semesters).';

COMMENT ON COLUMN academic.program.total_credits_required IS 'Credits needed to graduate; credit-based programs only (ck_program_credits).';

COMMENT ON COLUMN academic.program.min_credits_per_term IS 'Minimum load per term for full-time status; checked by the sis course registration rules.';

COMMENT ON COLUMN academic.program.max_credits_per_term IS 'Maximum registered credits per term; sis.course_registration rejects registrations above it.';

CREATE INDEX ix_program_campus_id ON academic.program (campus_id);

CREATE INDEX ix_program_department_id ON academic.program (department_id)
WHERE
    department_id IS NOT NULL;

CREATE INDEX ix_program_grading_scheme_id ON academic.program (grading_scheme_id);

-- -----------------------------------------------------------------------------
-- grade_level — Grade 1…12 (K-12) or Semester 1…8 (higher-ed) of a program
-- -----------------------------------------------------------------------------
CREATE TABLE academic.grade_level (
    grade_level_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    program_id uuid NOT NULL REFERENCES academic.program (program_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    sequence_no smallint NOT NULL,
    min_entry_age_years smallint,
    is_terminal boolean NOT NULL DEFAULT false,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_grade_level_code UNIQUE (code),
    CONSTRAINT uq_grade_level_program_sequence UNIQUE (program_id, sequence_no),
    CONSTRAINT uq_grade_level_grade_level_id_program_id UNIQUE (grade_level_id, program_id),
    CONSTRAINT ck_grade_level_sequence_no CHECK (sequence_no BETWEEN 0 AND 20),
    CONSTRAINT ck_grade_level_min_entry_age CHECK (
        min_entry_age_years BETWEEN 2 AND 60
    )
);

COMMENT ON TABLE academic.grade_level IS 'A step of progression inside a program: Grade 7 of Middle School, or Semester 3 of BSc CS. Sections, enrollments, admissions and curricula are per grade level.';

COMMENT ON COLUMN academic.grade_level.code IS 'Unique short code (G7, CS-S3).';

COMMENT ON COLUMN academic.grade_level.sequence_no IS 'Progression order: the K-12 grade number (0 = kindergarten) or the semester number. Promotion moves a student to the next sequence_no (possibly in the next program).';

COMMENT ON COLUMN academic.grade_level.min_entry_age_years IS 'Minimum completed age on the first day of the admission cycle''s academic year; checked when an application is submitted (admission.tg_application_check).';

COMMENT ON COLUMN academic.grade_level.is_terminal IS 'True for the last level of the program (Grade 5 of Primary, Semester 8): completing it graduates or moves the student to the next program.';

CREATE INDEX ix_grade_level_program_id ON academic.grade_level (program_id, sequence_no);

-- -----------------------------------------------------------------------------
-- course — a subject (K-12) or credit-bearing course (higher-ed)
-- -----------------------------------------------------------------------------
CREATE TABLE academic.course (
    course_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    department_id uuid NOT NULL REFERENCES core.department (department_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    description text,
    course_type academic.course_type NOT NULL DEFAULT 'core',
    credits numeric(4, 1),
    lecture_hours_per_week numeric(4, 1),
    lab_hours_per_week numeric(4, 1),
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT uq_course_code UNIQUE (code),
    CONSTRAINT ck_course_credits CHECK (
        credits > 0
        AND credits <= 30
    ),
    CONSTRAINT ck_course_hours CHECK (
        lecture_hours_per_week BETWEEN 0 AND 40
        AND lab_hours_per_week BETWEEN 0 AND 40
    )
);

COMMENT ON TABLE academic.course IS 'Catalogue entry for what is taught: a K-12 subject (MATH7) or a credit-bearing course (CS201 Data Structures). Owned by a department; run as course_offering rows. Soft-deleted master data.';

COMMENT ON COLUMN academic.course.course_type IS 'Shared ENUM academic.course_type: core, elective, lab, activity or project.';

COMMENT ON COLUMN academic.course.credits IS 'Credit value, numeric(4,1); NULL = non-credit K-12 subject. exam weights GPA by it and sis sums it against program.max_credits_per_term.';

COMMENT ON COLUMN academic.course.lecture_hours_per_week IS 'Nominal contact hours per week; timetable planning uses it to size the weekly periods.';

COMMENT ON COLUMN academic.course.lab_hours_per_week IS 'Nominal lab or practical hours per week.';

CREATE INDEX ix_course_department_id ON academic.course (department_id);

-- -----------------------------------------------------------------------------
-- course_prerequisite — course A requires course B (pure junction)
-- -----------------------------------------------------------------------------
CREATE TABLE academic.course_prerequisite (
    course_id uuid NOT NULL REFERENCES academic.course (course_id) ON DELETE CASCADE,
    prerequisite_course_id uuid NOT NULL REFERENCES academic.course (course_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    PRIMARY KEY (
        course_id,
        prerequisite_course_id
    ),
    CONSTRAINT ck_course_prerequisite_not_self CHECK (
        course_id <> prerequisite_course_id
    )
);

COMMENT ON TABLE academic.course_prerequisite IS 'Prerequisite graph: course_id may only be registered after prerequisite_course_id was completed with a passing grade (checked by sis registration). Cycles are rejected (trg_course_prerequisite_no_cycle).';

COMMENT ON COLUMN academic.course_prerequisite.prerequisite_course_id IS 'Course that must be passed first.';

CREATE INDEX ix_course_prerequisite_prerequisite_course_id ON academic.course_prerequisite (prerequisite_course_id);

-- -----------------------------------------------------------------------------
-- program_course — curriculum: which courses a program teaches at which level
-- -----------------------------------------------------------------------------
CREATE TABLE academic.program_course (
    program_course_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    program_id uuid NOT NULL REFERENCES academic.program (program_id),
    grade_level_id uuid,
    course_id uuid NOT NULL REFERENCES academic.course (course_id),
    is_mandatory boolean NOT NULL DEFAULT true,
    recommended_term_no smallint,
    effective_from_academic_year_id uuid REFERENCES academic.academic_year (academic_year_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_program_course UNIQUE NULLS NOT DISTINCT (
        program_id,
        grade_level_id,
        course_id
    ),
    CONSTRAINT fk_program_course_grade_level FOREIGN KEY (grade_level_id, program_id) REFERENCES academic.grade_level (grade_level_id, program_id),
    CONSTRAINT ck_program_course_recommended_term CHECK (
        recommended_term_no BETWEEN 1 AND 12
    )
);

COMMENT ON TABLE academic.program_course IS 'Curriculum of a program: the subjects of each K-12 grade, or the core and elective courses of each semester. grade_level_id NULL = elective pool open at any level of the program.';

COMMENT ON COLUMN academic.program_course.grade_level_id IS 'Level at which the course is taken; must belong to the same program (composite fk_program_course_grade_level). NULL = elective open at any level.';

COMMENT ON COLUMN academic.program_course.is_mandatory IS 'True = every student of the level takes it (K-12 subjects, degree core); false = elective.';

COMMENT ON COLUMN academic.program_course.recommended_term_no IS 'Term of the year in which the course is normally offered (1 = fall), for credit-based programs.';

COMMENT ON COLUMN academic.program_course.effective_from_academic_year_id IS 'First academic year this curriculum line applies to; NULL = since the program started.';

CREATE INDEX ix_program_course_program_id ON academic.program_course (program_id);

CREATE INDEX ix_program_course_grade_level_id ON academic.program_course (grade_level_id, program_id)
WHERE
    grade_level_id IS NOT NULL;

CREATE INDEX ix_program_course_course_id ON academic.program_course (course_id);

CREATE INDEX ix_program_course_effective_from_academic_year_id ON academic.program_course (
    effective_from_academic_year_id
)
WHERE
    effective_from_academic_year_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- section — homeroom class (K-12) or cohort (higher-ed) for one academic year
-- -----------------------------------------------------------------------------
CREATE TABLE academic.section (
    section_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    grade_level_id uuid NOT NULL REFERENCES academic.grade_level (grade_level_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    class_teacher_staff_id uuid REFERENCES hr.staff (staff_id),
    room_id uuid REFERENCES core.room (room_id),
    capacity smallint NOT NULL DEFAULT 30,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_section_year_campus_code UNIQUE (
        academic_year_id,
        campus_id,
        code
    ),
    CONSTRAINT uq_section_section_id_academic_year_id UNIQUE (section_id, academic_year_id),
    CONSTRAINT ck_section_capacity CHECK (capacity BETWEEN 1 AND 500)
);

COMMENT ON TABLE academic.section IS 'A class group for one academic year: K-12 homeroom (7-B, with class teacher and home room) or a higher-ed cohort (CS-2025, with a faculty advisor). Students enrol into a section through sis.student_enrollment.';

COMMENT ON COLUMN academic.section.code IS 'Section code unique per year and campus (7-B, CS-2025); the same code recurs every year.';

COMMENT ON COLUMN academic.section.class_teacher_staff_id IS 'Class teacher (K-12) or cohort advisor (higher-ed). A staff member is class teacher of at most one section per year (uix_section_class_teacher) and must work on the section''s campus (trg_section_check).';

COMMENT ON COLUMN academic.section.room_id IS 'Home room where the section is normally taught; must be on the section''s campus (trg_section_check). Timetable entries may use other rooms.';

COMMENT ON COLUMN academic.section.capacity IS 'Maximum number of enrolled students; sis rejects enrollments beyond it.';

CREATE INDEX ix_section_campus_id ON academic.section (campus_id, academic_year_id);

CREATE INDEX ix_section_academic_year_id ON academic.section (academic_year_id);

CREATE INDEX ix_section_grade_level_id ON academic.section (grade_level_id);

CREATE INDEX ix_section_room_id ON academic.section (room_id)
WHERE
    room_id IS NOT NULL;

CREATE UNIQUE INDEX uix_section_class_teacher ON academic.section (
    class_teacher_staff_id,
    academic_year_id
)
WHERE
    class_teacher_staff_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- course_offering — a course taught in a year (or term) on a campus
-- -----------------------------------------------------------------------------
CREATE TABLE academic.course_offering (
    course_offering_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    course_id uuid NOT NULL REFERENCES academic.course (course_id),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    term_id uuid,
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    section_id uuid,
    grading_scheme_id uuid REFERENCES academic.grading_scheme (grading_scheme_id),
    room_id uuid REFERENCES core.room (room_id),
    offering_code varchar(30) NOT NULL,
    capacity smallint,
    delivery_mode varchar(12) NOT NULL DEFAULT 'in_person',
    status academic.offering_status NOT NULL DEFAULT 'planned',
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_course_offering_code UNIQUE (offering_code),
    CONSTRAINT fk_course_offering_term FOREIGN KEY (term_id, academic_year_id) REFERENCES academic.term (term_id, academic_year_id),
    CONSTRAINT fk_course_offering_section FOREIGN KEY (section_id, academic_year_id) REFERENCES academic.section (section_id, academic_year_id),
    CONSTRAINT ck_course_offering_capacity CHECK (capacity BETWEEN 1 AND 1000),
    CONSTRAINT ck_course_offering_delivery_mode CHECK (
        delivery_mode IN (
            'in_person',
            'online',
            'hybrid'
        )
    )
);

COMMENT ON TABLE academic.course_offering IS 'A course run in an academic year (full year) or a single term on a campus: K-12 subject taught to one section (MATH7 for 7-B), or a semester course open to registration (CS201 Fall 2026). Timetable, attendance, exams, LMS and registrations hang off it.';

COMMENT ON COLUMN academic.course_offering.term_id IS 'Term or semester the offering runs in; NULL = full academic year (typical for K-12). Must belong to the same academic year (composite fk_course_offering_term).';

COMMENT ON COLUMN academic.course_offering.section_id IS 'Section taught (K-12); NULL = open to registration by any eligible student (higher-ed). Must be a section of the same year (fk_course_offering_section) and campus (trg_course_offering_check).';

COMMENT ON COLUMN academic.course_offering.grading_scheme_id IS 'Overrides the program''s default grading scheme for this offering; NULL = use the program default.';

COMMENT ON COLUMN academic.course_offering.room_id IS 'Default venue; timetable entries may override per period. Must be on the offering''s campus.';

COMMENT ON COLUMN academic.course_offering.offering_code IS 'Unique code shown on timetables and transcripts (MATH7-7B-2026, CS201-FA26-01).';

COMMENT ON COLUMN academic.course_offering.capacity IS 'Seat limit for registrations (higher-ed); NULL = limited by the section capacity.';

COMMENT ON COLUMN academic.course_offering.delivery_mode IS 'in_person, online or hybrid.';

COMMENT ON COLUMN academic.course_offering.status IS 'Module ENUM academic.offering_status; sis registrations are accepted only while open and inside the term registration window.';

CREATE INDEX ix_course_offering_course_id ON academic.course_offering (course_id);

CREATE INDEX ix_course_offering_academic_year_id ON academic.course_offering (academic_year_id, campus_id);

CREATE INDEX ix_course_offering_term_id ON academic.course_offering (term_id, academic_year_id)
WHERE
    term_id IS NOT NULL;

CREATE INDEX ix_course_offering_campus_id ON academic.course_offering (campus_id);

CREATE INDEX ix_course_offering_section_id ON academic.course_offering (section_id, academic_year_id)
WHERE
    section_id IS NOT NULL;

CREATE INDEX ix_course_offering_grading_scheme_id ON academic.course_offering (grading_scheme_id)
WHERE
    grading_scheme_id IS NOT NULL;

CREATE INDEX ix_course_offering_room_id ON academic.course_offering (room_id)
WHERE
    room_id IS NOT NULL;

CREATE UNIQUE INDEX uix_course_offering_section_course ON academic.course_offering (
    section_id,
    course_id,
    term_id
) NULLS NOT DISTINCT
WHERE
    section_id IS NOT NULL
    AND status <> 'cancelled';

-- -----------------------------------------------------------------------------
-- offering_instructor — teachers of an offering, with validity
-- -----------------------------------------------------------------------------
CREATE TABLE academic.offering_instructor (
    offering_instructor_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id) ON DELETE CASCADE,
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    instructor_role varchar(20) NOT NULL DEFAULT 'primary',
    is_primary boolean NOT NULL DEFAULT true,
    valid_from date NOT NULL,
    valid_to date,
    validity daterange GENERATED ALWAYS AS (
        daterange (valid_from, valid_to, '[]')
    ) STORED,
    load_percentage core.percentage NOT NULL DEFAULT 100,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_offering_instructor_dates CHECK (valid_to >= valid_from),
    CONSTRAINT ck_offering_instructor_role CHECK (
        instructor_role IN (
            'primary',
            'co_instructor',
            'lab_instructor',
            'teaching_assistant'
        )
    ),
    CONSTRAINT ck_offering_instructor_primary_role CHECK (
        NOT is_primary
        OR instructor_role = 'primary'
    ),
    CONSTRAINT ex_offering_instructor_staff_overlap EXCLUDE USING gist (
        course_offering_id
        WITH
            =,
            staff_id
        WITH
            =,
            validity
        WITH
            &&
    ),
    CONSTRAINT ex_offering_instructor_primary_overlap EXCLUDE USING gist (
        course_offering_id
        WITH
            =,
            validity
        WITH
            &&
    )
    WHERE (is_primary)
);

COMMENT ON TABLE academic.offering_instructor IS 'Who teaches an offering and when: one primary instructor at any time (ex_offering_instructor_primary_overlap) plus co-instructors, lab instructors and TAs. A change of teacher mid-year closes one row and opens another, keeping history.';

COMMENT ON COLUMN academic.offering_instructor.instructor_role IS 'primary, co_instructor, lab_instructor or teaching_assistant.';

COMMENT ON COLUMN academic.offering_instructor.is_primary IS 'True for the teacher of record (marks entry, attendance, report-card signature); at most one per offering on any day.';

COMMENT ON COLUMN academic.offering_instructor.validity IS 'Generated: daterange(valid_from, valid_to, ''[]''); open-ended when valid_to is NULL.';

COMMENT ON COLUMN academic.offering_instructor.load_percentage IS 'Share of the teaching load for workload reports (co-taught courses split 50/50).';

CREATE INDEX ix_offering_instructor_course_offering_id ON academic.offering_instructor (course_offering_id);

CREATE INDEX ix_offering_instructor_staff_id ON academic.offering_instructor (staff_id);

-- -----------------------------------------------------------------------------
-- Cross-row rule: terms and holidays lie inside their academic year
-- -----------------------------------------------------------------------------
CREATE FUNCTION academic.tg_within_academic_year() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_year academic.academic_year%ROWTYPE;
BEGIN
    SELECT * INTO v_year FROM academic.academic_year yr WHERE yr.academic_year_id = NEW.academic_year_id;
    IF NEW.start_date < v_year.start_date OR NEW.end_date > v_year.end_date THEN
        RAISE EXCEPTION '% [%, %] lies outside academic year % [%, %]',
            TG_TABLE_NAME, NEW.start_date, NEW.end_date, v_year.name, v_year.start_date, v_year.end_date
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION academic.tg_within_academic_year () IS 'BEFORE INSERT/UPDATE on term and holiday: start_date and end_date must lie inside the academic year.';

CREATE TRIGGER trg_term_within_year
    BEFORE INSERT OR UPDATE OF academic_year_id, start_date, end_date ON academic.term
    FOR EACH ROW EXECUTE FUNCTION academic.tg_within_academic_year();

CREATE TRIGGER trg_holiday_within_year
    BEFORE INSERT OR UPDATE OF academic_year_id, start_date, end_date ON academic.holiday
    FOR EACH ROW EXECUTE FUNCTION academic.tg_within_academic_year();

-- -----------------------------------------------------------------------------
-- Cross-row rule: band native points stay within the scheme scale
-- -----------------------------------------------------------------------------
CREATE FUNCTION academic.tg_grading_scheme_band_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_max numeric(4,2);
BEGIN
    SELECT sch.max_grade_point INTO v_max
    FROM academic.grading_scheme sch WHERE sch.grading_scheme_id = NEW.grading_scheme_id;
    IF NEW.scale_grade_point IS NOT NULL AND (v_max IS NULL OR NEW.scale_grade_point > v_max) THEN
        RAISE EXCEPTION 'Band % has native grade point % but scheme % has scale %',
            NEW.grade_label, NEW.scale_grade_point, NEW.grading_scheme_id, coalesce(v_max::text, 'none')
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION academic.tg_grading_scheme_band_check () IS 'BEFORE INSERT/UPDATE on grading_scheme_band: scale_grade_point needs a scheme with a point scale and may not exceed grading_scheme.max_grade_point.';

CREATE TRIGGER trg_grading_scheme_band_check
    BEFORE INSERT OR UPDATE OF grading_scheme_id, scale_grade_point ON academic.grading_scheme_band
    FOR EACH ROW EXECUTE FUNCTION academic.tg_grading_scheme_band_check();

-- -----------------------------------------------------------------------------
-- Cross-row rule: the prerequisite graph has no cycles
-- -----------------------------------------------------------------------------
CREATE FUNCTION academic.tg_course_prerequisite_no_cycle() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    -- Walk from the new prerequisite down its own prerequisites; reaching the
    -- dependent course again would close a cycle.
    IF EXISTS (
        WITH RECURSIVE chain (course_id) AS (
            SELECT cp.prerequisite_course_id
            FROM academic.course_prerequisite cp
            WHERE cp.course_id = NEW.prerequisite_course_id
            UNION
            SELECT cp.prerequisite_course_id
            FROM academic.course_prerequisite cp
            JOIN chain ch ON cp.course_id = ch.course_id
        )
        SELECT 1 FROM chain WHERE chain.course_id = NEW.course_id
    ) THEN
        RAISE EXCEPTION 'Prerequisite % → % would create a cycle', NEW.course_id, NEW.prerequisite_course_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION academic.tg_course_prerequisite_no_cycle () IS 'BEFORE INSERT/UPDATE on course_prerequisite: rejects an edge that would make a course (indirectly) its own prerequisite.';

CREATE TRIGGER trg_course_prerequisite_no_cycle
    BEFORE INSERT OR UPDATE ON academic.course_prerequisite
    FOR EACH ROW EXECUTE FUNCTION academic.tg_course_prerequisite_no_cycle();

-- -----------------------------------------------------------------------------
-- Cross-row rule: a section's grade level, home room and class teacher belong
-- to the section's campus
-- -----------------------------------------------------------------------------
CREATE FUNCTION academic.tg_section_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_campus uuid;
BEGIN
    SELECT prg.campus_id INTO v_campus
    FROM academic.grade_level grl JOIN academic.program prg ON prg.program_id = grl.program_id
    WHERE grl.grade_level_id = NEW.grade_level_id;
    IF v_campus <> NEW.campus_id THEN
        RAISE EXCEPTION 'Grade level % belongs to a program of another campus', NEW.grade_level_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.room_id IS NOT NULL THEN
        SELECT rm.campus_id INTO v_campus FROM core.room rm WHERE rm.room_id = NEW.room_id;
        IF v_campus <> NEW.campus_id THEN
            RAISE EXCEPTION 'Room % is not on the campus of section %', NEW.room_id, NEW.code
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    IF NEW.class_teacher_staff_id IS NOT NULL THEN
        SELECT stf.campus_id INTO v_campus FROM hr.staff stf WHERE stf.staff_id = NEW.class_teacher_staff_id;
        IF v_campus <> NEW.campus_id THEN
            RAISE EXCEPTION 'Class teacher % works on another campus than section %', NEW.class_teacher_staff_id, NEW.code
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION academic.tg_section_check () IS 'BEFORE INSERT/UPDATE on section: grade level (via program), home room and class teacher must all be on the section''s campus.';

CREATE TRIGGER trg_section_check
    BEFORE INSERT OR UPDATE OF campus_id, grade_level_id, room_id, class_teacher_staff_id ON academic.section
    FOR EACH ROW EXECUTE FUNCTION academic.tg_section_check();

-- -----------------------------------------------------------------------------
-- Cross-row rule: an offering's section, term and room match its campus, and
-- only active courses are offered
-- -----------------------------------------------------------------------------
CREATE FUNCTION academic.tg_course_offering_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_campus uuid;
BEGIN
    IF TG_OP = 'INSERT' AND EXISTS (SELECT 1 FROM academic.course crs
                                    WHERE crs.course_id = NEW.course_id
                                      AND (NOT crs.is_active OR crs.deleted_at IS NOT NULL)) THEN
        RAISE EXCEPTION 'Course % is inactive and cannot be offered', NEW.course_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.section_id IS NOT NULL THEN
        SELECT sec.campus_id INTO v_campus FROM academic.section sec WHERE sec.section_id = NEW.section_id;
        IF v_campus <> NEW.campus_id THEN
            RAISE EXCEPTION 'Section % is on another campus than offering %', NEW.section_id, NEW.offering_code
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    IF NEW.term_id IS NOT NULL THEN
        SELECT trm.campus_id INTO v_campus FROM academic.term trm WHERE trm.term_id = NEW.term_id;
        IF v_campus IS NOT NULL AND v_campus <> NEW.campus_id THEN
            RAISE EXCEPTION 'Term % follows the calendar of another campus', NEW.term_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    IF NEW.room_id IS NOT NULL THEN
        SELECT rm.campus_id INTO v_campus FROM core.room rm WHERE rm.room_id = NEW.room_id;
        IF v_campus <> NEW.campus_id THEN
            RAISE EXCEPTION 'Room % is not on the campus of offering %', NEW.room_id, NEW.offering_code
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION academic.tg_course_offering_check () IS 'BEFORE INSERT/UPDATE on course_offering: course must be active (on insert); section, term calendar and room must match the offering''s campus.';

CREATE TRIGGER trg_course_offering_check
    BEFORE INSERT OR UPDATE OF course_id, campus_id, section_id, term_id, room_id ON academic.course_offering
    FOR EACH ROW EXECUTE FUNCTION academic.tg_course_offering_check();

-- =============================================================================
-- 16 · admission — inquiries, admission cycles, applications, assessments,
-- decisions and offers
-- Module doc: docs/modules/16-admission.md
-- Depends on: core (campus, room), people (person, guardian, relationship_type),
-- iam (app_user), docs (document_type, file), hr (staff), academic (academic_year,
-- program, grade_level).
-- Shared ENUMs used: admission.inquiry_status, admission.application_status (02_types.sql).
-- Funnel: inquiry (lead at the admission desk, with follow-ups) → application in an
-- admission cycle (seats per grade level) → documents, entrance test and interview
-- → decision (offered, waitlisted or rejected) → offer accepted → sis creates the
-- student and sets the application to enrolled (the hand-off; sis references
-- admission, never the other way round). Every status change is written to
-- application_status_history by trg_application_after.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs
-- -----------------------------------------------------------------------------
CREATE TYPE admission.cycle_status AS ENUM ('planned', 'open', 'closed');

COMMENT ON TYPE admission.cycle_status IS 'Admission cycle lifecycle: planned (seats being set up) → open (applications accepted inside the application window) → closed (no new applications; decisions and offers continue).';

CREATE TYPE admission.document_status AS ENUM ('pending', 'received', 'verified', 'rejected');

COMMENT ON TYPE admission.document_status IS 'Checklist state of one application document: pending (not yet uploaded) → received (file attached) → verified by the admission desk, or rejected with a reason (a new file resets it to received).';

CREATE TYPE admission.assessment_status AS ENUM ('scheduled', 'completed', 'no_show', 'cancelled');

COMMENT ON TYPE admission.assessment_status IS 'Entrance test or interview state: scheduled → completed (score and result recorded), no_show, or cancelled (frees the assessor and room slot).';

-- -----------------------------------------------------------------------------
-- inquiry_source — where leads come from (admin-configurable lookup)
-- -----------------------------------------------------------------------------
CREATE TABLE admission.inquiry_source (
    inquiry_source_code core.code PRIMARY KEY,
    name text NOT NULL,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid
);

COMMENT ON TABLE admission.inquiry_source IS 'Lead source of an inquiry (walk-in, website, open day, referral …); admin-configurable lookup used for funnel reports.';

-- -----------------------------------------------------------------------------
-- inquiry — a prospective family's first contact with the admission desk
-- -----------------------------------------------------------------------------
CREATE TABLE admission.inquiry (
    inquiry_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    academic_year_id uuid REFERENCES academic.academic_year (academic_year_id),
    program_id uuid REFERENCES academic.program (program_id),
    grade_level_id uuid REFERENCES academic.grade_level (grade_level_id),
    person_id uuid REFERENCES people.person (person_id),
    assigned_to_staff_id uuid REFERENCES hr.staff (staff_id),
    inquiry_source_code core.code NOT NULL DEFAULT 'walk_in' REFERENCES admission.inquiry_source (inquiry_source_code) ON UPDATE CASCADE,
    inquiry_no varchar(30) NOT NULL,
    contact_name text NOT NULL,
    contact_email core.email,
    contact_phone core.phone,
    prospect_name text,
    prospect_date_of_birth date,
    status admission.inquiry_status NOT NULL DEFAULT 'new',
    received_at timestamptz NOT NULL DEFAULT now(),
    next_follow_up_on date,
    visit_scheduled_at timestamptz,
    lost_reason text,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_inquiry_no UNIQUE (inquiry_no),
    CONSTRAINT fk_inquiry_grade_level_program FOREIGN KEY (grade_level_id, program_id) REFERENCES academic.grade_level (grade_level_id, program_id),
    CONSTRAINT ck_inquiry_contact CHECK (
        num_nonnulls (contact_email, contact_phone) >= 1
    ),
    CONSTRAINT ck_inquiry_lost_reason CHECK (
        status <> 'lost'
        OR lost_reason IS NOT NULL
    ),
    CONSTRAINT ck_inquiry_visit CHECK (
        status <> 'visit_scheduled'
        OR visit_scheduled_at IS NOT NULL
    ),
    CONSTRAINT ck_inquiry_grade_needs_program CHECK (
        grade_level_id IS NULL
        OR program_id IS NOT NULL
    )
);

COMMENT ON TABLE admission.inquiry IS 'Lead captured by the admission desk (walk-in, phone, website, open day). Worked through follow-ups by the assigned admission officer until the family applies (applied), the child enrols (converted) or the lead is lost.';

COMMENT ON COLUMN admission.inquiry.academic_year_id IS 'Academic year the family wants to join; NULL = undecided.';

COMMENT ON COLUMN admission.inquiry.program_id IS 'Program of interest; must run on the inquiry''s campus (trg_inquiry_check).';

COMMENT ON COLUMN admission.inquiry.grade_level_id IS 'Grade level or semester of interest; must belong to program_id (fk_inquiry_grade_level_program).';

COMMENT ON COLUMN admission.inquiry.person_id IS 'The inquiring adult once a people.person exists (e.g. after a campus visit was booked); NULL for anonymous leads that only left contact details.';

COMMENT ON COLUMN admission.inquiry.assigned_to_staff_id IS 'Admission officer who owns the lead and its follow-ups.';

COMMENT ON COLUMN admission.inquiry.inquiry_no IS 'Human reference quoted to the family (INQ-2026-0041).';

COMMENT ON COLUMN admission.inquiry.contact_name IS 'Name of the inquiring adult as given; kept even after person_id is linked.';

COMMENT ON COLUMN admission.inquiry.prospect_name IS 'Name of the prospective student, free text until an application creates the person.';

COMMENT ON COLUMN admission.inquiry.status IS 'Shared ENUM admission.inquiry_status: new → contacted → visit_scheduled → applied (an application references the inquiry) → converted (the applicant enrolled), or lost. applied and converted are set by trg_application_after.';

COMMENT ON COLUMN admission.inquiry.next_follow_up_on IS 'Date of the next planned contact; maintained by trg_inquiry_follow_up_sync and drives the desk''s follow-up queue.';

COMMENT ON COLUMN admission.inquiry.lost_reason IS 'Why the lead was lost (chose another school, fees, distance); required when status = lost.';

CREATE INDEX ix_inquiry_campus_id ON admission.inquiry (campus_id, status);

CREATE INDEX ix_inquiry_academic_year_id ON admission.inquiry (academic_year_id)
WHERE
    academic_year_id IS NOT NULL;

CREATE INDEX ix_inquiry_program_id ON admission.inquiry (program_id)
WHERE
    program_id IS NOT NULL;

CREATE INDEX ix_inquiry_grade_level_id ON admission.inquiry (grade_level_id, program_id)
WHERE
    grade_level_id IS NOT NULL;

CREATE INDEX ix_inquiry_person_id ON admission.inquiry (person_id)
WHERE
    person_id IS NOT NULL;

CREATE INDEX ix_inquiry_assigned_to_staff_id ON admission.inquiry (
    assigned_to_staff_id,
    next_follow_up_on
);

CREATE INDEX ix_inquiry_inquiry_source_code ON admission.inquiry (inquiry_source_code);

-- -----------------------------------------------------------------------------
-- inquiry_follow_up — log of every contact with an inquiring family
-- -----------------------------------------------------------------------------
CREATE TABLE admission.inquiry_follow_up (
    inquiry_follow_up_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    inquiry_id uuid NOT NULL REFERENCES admission.inquiry (inquiry_id) ON DELETE CASCADE,
    followed_up_by_staff_id uuid REFERENCES hr.staff (staff_id),
    channel varchar(20) NOT NULL,
    followed_up_at timestamptz NOT NULL DEFAULT now(),
    summary text NOT NULL,
    outcome varchar(20) NOT NULL DEFAULT 'reached',
    next_follow_up_on date,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_inquiry_follow_up_channel CHECK (
        channel IN (
            'phone',
            'email',
            'sms',
            'whatsapp',
            'in_person',
            'campus_visit'
        )
    ),
    CONSTRAINT ck_inquiry_follow_up_outcome CHECK (
        outcome IN (
            'reached',
            'no_answer',
            'visit_booked',
            'info_sent',
            'will_apply',
            'not_interested'
        )
    )
);

COMMENT ON TABLE admission.inquiry_follow_up IS 'One contact attempt on an inquiry (call, e-mail, campus visit). Inserting a row rolls the inquiry forward: new → contacted and next_follow_up_on copied (trg_inquiry_follow_up_sync).';

COMMENT ON COLUMN admission.inquiry_follow_up.channel IS 'phone, email, sms, whatsapp, in_person or campus_visit.';

COMMENT ON COLUMN admission.inquiry_follow_up.outcome IS 'reached, no_answer, visit_booked, info_sent, will_apply or not_interested.';

COMMENT ON COLUMN admission.inquiry_follow_up.next_follow_up_on IS 'Next planned contact agreed in this follow-up; copied to inquiry.next_follow_up_on.';

CREATE INDEX ix_inquiry_follow_up_inquiry_id ON admission.inquiry_follow_up (inquiry_id, followed_up_at);

CREATE INDEX ix_inquiry_follow_up_followed_up_by_staff_id ON admission.inquiry_follow_up (followed_up_by_staff_id)
WHERE
    followed_up_by_staff_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- admission_cycle — intake of one program for one academic year on a campus
-- -----------------------------------------------------------------------------
CREATE TABLE admission.admission_cycle (
    admission_cycle_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    program_id uuid NOT NULL REFERENCES academic.program (program_id),
    code varchar(30) NOT NULL,
    name text NOT NULL,
    opens_on date NOT NULL,
    closes_on date NOT NULL,
    application_window daterange GENERATED ALWAYS AS (
        daterange (opens_on, closes_on, '[]')
    ) STORED,
    status admission.cycle_status NOT NULL DEFAULT 'planned',
    application_fee_amount core.amount NOT NULL DEFAULT 0,
    offer_validity_days smallint NOT NULL DEFAULT 14,
    description text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_admission_cycle_code UNIQUE (code),
    CONSTRAINT ck_admission_cycle_dates CHECK (closes_on > opens_on),
    CONSTRAINT ck_admission_cycle_fee CHECK (application_fee_amount >= 0),
    CONSTRAINT ck_admission_cycle_offer_validity CHECK (
        offer_validity_days BETWEEN 1 AND 90
    ),
    CONSTRAINT ex_admission_cycle_overlap EXCLUDE USING gist (
        program_id
        WITH
            =,
            academic_year_id
        WITH
            =,
            application_window
        WITH
            &&
    )
);

COMMENT ON TABLE admission.admission_cycle IS 'One intake: a program''s admissions for an academic year on its campus (Middle School 2027-28, BSc CS Fall 2027). Holds the application window, fee and offer validity; seats are set per grade level in admission_cycle_seat. Windows of one program and year never overlap.';

COMMENT ON COLUMN admission.admission_cycle.academic_year_id IS 'Year the admitted students join (usually the next year: cycles for 2027-28 open in autumn 2026).';

COMMENT ON COLUMN admission.admission_cycle.campus_id IS 'Campus of the intake; must equal the program''s campus (trg_admission_cycle_check).';

COMMENT ON COLUMN admission.admission_cycle.application_window IS 'Generated: daterange(opens_on, closes_on, ''[]''); applications can be submitted only inside it (trg_application_check) and it drives ex_admission_cycle_overlap.';

COMMENT ON COLUMN admission.admission_cycle.status IS 'Module ENUM admission.cycle_status; submissions need status open and a date inside the window.';

COMMENT ON COLUMN admission.admission_cycle.application_fee_amount IS 'Non-refundable application fee in organization currency, copied to each application; the admission fee itself is invoiced by finance after enrollment (fee head admission).';

COMMENT ON COLUMN admission.admission_cycle.offer_validity_days IS 'Days an offer stays open; trg_application_check sets application.offer_expires_on = decision date + this.';

CREATE INDEX ix_admission_cycle_academic_year_id ON admission.admission_cycle (academic_year_id);

CREATE INDEX ix_admission_cycle_campus_id ON admission.admission_cycle (campus_id, status);

CREATE INDEX ix_admission_cycle_program_id ON admission.admission_cycle (program_id);

-- -----------------------------------------------------------------------------
-- admission_cycle_seat — seats offered per grade level in a cycle
-- -----------------------------------------------------------------------------
CREATE TABLE admission.admission_cycle_seat (
    admission_cycle_seat_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    admission_cycle_id uuid NOT NULL REFERENCES admission.admission_cycle (admission_cycle_id) ON DELETE CASCADE,
    grade_level_id uuid NOT NULL REFERENCES academic.grade_level (grade_level_id),
    seats_total smallint NOT NULL,
    seats_reserved smallint NOT NULL DEFAULT 0,
    waitlist_limit smallint NOT NULL DEFAULT 0,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_admission_cycle_seat_grade UNIQUE (
        admission_cycle_id,
        grade_level_id
    ),
    CONSTRAINT ck_admission_cycle_seat_total CHECK (
        seats_total BETWEEN 0 AND 1000
    ),
    CONSTRAINT ck_admission_cycle_seat_reserved CHECK (
        seats_reserved BETWEEN 0 AND seats_total
    ),
    CONSTRAINT ck_admission_cycle_seat_waitlist CHECK (
        waitlist_limit BETWEEN 0 AND 500
    )
);

COMMENT ON TABLE admission.admission_cycle_seat IS 'Seat plan of a cycle: how many places each grade level (or entry semester) offers. A grade without a row is not open for applications. Offers can never exceed open seats and seats can never be cut below the offers already made (trg_application_check, trg_admission_cycle_seat_check; the API answers 409).';

COMMENT ON COLUMN admission.admission_cycle_seat.seats_total IS 'Places available to new students at this grade level in this cycle.';

COMMENT ON COLUMN admission.admission_cycle_seat.seats_reserved IS 'Places held back (staff children, sibling priority, transfers) and not available to general offers. Open seats = seats_total - seats_reserved.';

COMMENT ON COLUMN admission.admission_cycle_seat.waitlist_limit IS 'Maximum waitlist length; 0 = no waitlist (rejected instead).';

CREATE INDEX ix_admission_cycle_seat_grade_level_id ON admission.admission_cycle_seat (grade_level_id);

-- -----------------------------------------------------------------------------
-- application — one applicant's application to one cycle and grade level
-- -----------------------------------------------------------------------------
CREATE TABLE admission.application (
    application_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    admission_cycle_id uuid NOT NULL REFERENCES admission.admission_cycle (admission_cycle_id),
    applicant_person_id uuid NOT NULL REFERENCES people.person (person_id),
    grade_level_id uuid NOT NULL REFERENCES academic.grade_level (grade_level_id),
    inquiry_id uuid REFERENCES admission.inquiry (inquiry_id),
    application_no varchar(30) NOT NULL,
    status admission.application_status NOT NULL DEFAULT 'draft',
    submitted_at timestamptz,
    decided_at timestamptz,
    decided_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    decision_remarks text,
    offer_expires_on date,
    offer_responded_at timestamptz,
    waitlist_rank smallint,
    previous_school_name text,
    previous_grade_completed varchar(30),
    has_sibling_in_school boolean NOT NULL DEFAULT false,
    application_fee_amount core.amount NOT NULL DEFAULT 0,
    is_fee_waived boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_application_no UNIQUE (application_no),
    CONSTRAINT ck_application_submitted CHECK (
        status = 'draft'
        OR submitted_at IS NOT NULL
    ),
    CONSTRAINT ck_application_decided CHECK (
        status NOT IN (
            'offered',
            'accepted',
            'waitlisted',
            'rejected',
            'enrolled'
        )
        OR decided_at IS NOT NULL
    ),
    CONSTRAINT ck_application_offer CHECK (
        status NOT IN (
            'offered',
            'accepted',
            'enrolled'
        )
        OR offer_expires_on IS NOT NULL
    ),
    CONSTRAINT ck_application_offer_response CHECK (
        status NOT IN ('accepted', 'enrolled')
        OR offer_responded_at IS NOT NULL
    ),
    CONSTRAINT ck_application_waitlist_rank CHECK (
        (status = 'waitlisted') = (waitlist_rank IS NOT NULL)
        AND (
            waitlist_rank IS NULL
            OR waitlist_rank >= 1
        )
    ),
    CONSTRAINT ck_application_decision_order CHECK (decided_at >= submitted_at),
    CONSTRAINT ck_application_fee CHECK (application_fee_amount >= 0),
    CONSTRAINT ck_application_fee_waiver CHECK (
        NOT is_fee_waived
        OR application_fee_amount = 0
    )
);

COMMENT ON TABLE admission.application IS 'An applicant''s application to one admission cycle and grade level, carrying the full status workflow (draft → submitted → under_review → assessment_scheduled → offered, waitlisted or rejected → accepted → enrolled, or withdrawn). Transitions are validated by trg_application_check and logged by trg_application_after. sis creates the student from an accepted application and sets it to enrolled.';

COMMENT ON COLUMN admission.application.applicant_person_id IS 'The prospective student as a people.person (created by the desk or the parent portal when the application starts; no app_user yet).';

COMMENT ON COLUMN admission.application.grade_level_id IS 'Grade level or entry semester applied for; the cycle must offer seats for it (admission_cycle_seat) and the applicant must meet grade_level.min_entry_age_years on the first day of the cycle''s academic year.';

COMMENT ON COLUMN admission.application.inquiry_id IS 'Inquiry the application came from, if any; a live application moves the inquiry to applied, enrolling it to converted.';

COMMENT ON COLUMN admission.application.application_no IS 'Reference quoted to the family (APP-2027-MID-0007).';

COMMENT ON COLUMN admission.application.status IS 'Shared ENUM admission.application_status. Allowed transitions are listed in the module doc §5; enrolled is set only by sis from accepted. One live application per applicant and cycle (uix_application_live).';

COMMENT ON COLUMN admission.application.submitted_at IS 'When the family submitted; must fall inside the cycle''s application window while the cycle is open.';

COMMENT ON COLUMN admission.application.decided_at IS 'When the latest decision (offered, waitlisted, rejected) was taken; defaulted by trg_application_check.';

COMMENT ON COLUMN admission.application.decided_by_user_id IS 'Login that took the decision (principal, registrar or admission officer).';

COMMENT ON COLUMN admission.application.decision_remarks IS 'Reason or conditions of the decision, shown in the offer letter or rejection notice.';

COMMENT ON COLUMN admission.application.offer_expires_on IS 'Last day the family can accept the offer; defaulted from admission_cycle.offer_validity_days. Accepting later is rejected (409); admission.fn_expire_offers() withdraws lapsed offers nightly.';

COMMENT ON COLUMN admission.application.offer_responded_at IS 'When the family accepted or declined the offer.';

COMMENT ON COLUMN admission.application.waitlist_rank IS 'Position on the waitlist (1 = next offer); set exactly while status = waitlisted (auto-assigned as last place when omitted), unique per cycle and grade (uix_application_waitlist_rank), never beyond admission_cycle_seat.waitlist_limit.';

COMMENT ON COLUMN admission.application.has_sibling_in_school IS 'Sibling already enrolled; sibling priority uses the reserved seats.';

COMMENT ON COLUMN admission.application.application_fee_amount IS 'Application fee charged, copied from the cycle on insert unless waived (0 when is_fee_waived).';

CREATE INDEX ix_application_admission_cycle_id ON admission.application (
    admission_cycle_id,
    grade_level_id,
    status
);

CREATE INDEX ix_application_applicant_person_id ON admission.application (applicant_person_id);

CREATE INDEX ix_application_grade_level_id ON admission.application (grade_level_id);

CREATE INDEX ix_application_inquiry_id ON admission.application (inquiry_id)
WHERE
    inquiry_id IS NOT NULL;

CREATE INDEX ix_application_decided_by_user_id ON admission.application (decided_by_user_id)
WHERE
    decided_by_user_id IS NOT NULL;

CREATE UNIQUE INDEX uix_application_live ON admission.application (
    admission_cycle_id,
    applicant_person_id
)
WHERE
    status NOT IN ('rejected', 'withdrawn');

CREATE UNIQUE INDEX uix_application_waitlist_rank ON admission.application (
    admission_cycle_id,
    grade_level_id,
    waitlist_rank
)
WHERE
    status = 'waitlisted';

-- -----------------------------------------------------------------------------
-- application_guardian — parents or guardians named on an application
-- -----------------------------------------------------------------------------
CREATE TABLE admission.application_guardian (
    application_guardian_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    application_id uuid NOT NULL REFERENCES admission.application (application_id) ON DELETE CASCADE,
    guardian_id uuid NOT NULL REFERENCES people.guardian (guardian_id),
    relationship_type_code core.code NOT NULL REFERENCES people.relationship_type (relationship_type_code) ON UPDATE CASCADE,
    is_primary_contact boolean NOT NULL DEFAULT false,
    lives_with_applicant boolean NOT NULL DEFAULT true,
    is_fee_payer boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_application_guardian UNIQUE (application_id, guardian_id)
);

COMMENT ON TABLE admission.application_guardian IS 'Guardians declared on an application with their relationship to the applicant; sis copies them into sis.student_guardian on enrollment. At most one primary contact per application (uix_application_guardian_primary).';

COMMENT ON COLUMN admission.application_guardian.is_primary_contact IS 'Receives all admission correspondence (status e-mails, offer letter).';

COMMENT ON COLUMN admission.application_guardian.is_fee_payer IS 'Guardian who will be invoiced the admission and tuition fees after enrollment.';

CREATE INDEX ix_application_guardian_guardian_id ON admission.application_guardian (guardian_id);

CREATE INDEX ix_application_guardian_relationship_type_code ON admission.application_guardian (relationship_type_code);

CREATE UNIQUE INDEX uix_application_guardian_primary ON admission.application_guardian (application_id)
WHERE
    is_primary_contact;

-- -----------------------------------------------------------------------------
-- application_document — document checklist of an application
-- -----------------------------------------------------------------------------
CREATE TABLE admission.application_document (
    application_document_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    application_id uuid NOT NULL REFERENCES admission.application (application_id) ON DELETE CASCADE,
    document_type_code core.code NOT NULL REFERENCES docs.document_type (document_type_code) ON UPDATE CASCADE,
    file_id uuid REFERENCES docs.file (file_id),
    is_required boolean NOT NULL DEFAULT true,
    status admission.document_status NOT NULL DEFAULT 'pending',
    received_at timestamptz,
    verified_at timestamptz,
    verified_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    rejection_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_application_document_type UNIQUE (
        application_id,
        document_type_code
    ),
    CONSTRAINT ck_application_document_file CHECK (
        status = 'pending'
        OR (
            file_id IS NOT NULL
            AND received_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_application_document_verified CHECK (
        status <> 'verified'
        OR (
            verified_at IS NOT NULL
            AND verified_by_user_id IS NOT NULL
        )
    ),
    CONSTRAINT ck_application_document_rejected CHECK (
        status <> 'rejected'
        OR rejection_reason IS NOT NULL
    ),
    CONSTRAINT ck_application_document_order CHECK (verified_at >= received_at)
);

COMMENT ON TABLE admission.application_document IS 'Checklist line of an application: one row per document type the desk requires or the family uploaded (birth certificate, last report card, photo …). An application can be offered only when every required document is verified (trg_application_check).';

COMMENT ON COLUMN admission.application_document.file_id IS 'Uploaded file in docs.file; NULL while pending. On enrollment sis may copy it to docs.person_document.';

COMMENT ON COLUMN admission.application_document.is_required IS 'Required by the cycle''s checklist (true) or optional supporting material (false).';

COMMENT ON COLUMN admission.application_document.status IS 'Module ENUM admission.document_status; verified needs verifier and time, rejected needs a reason.';

CREATE INDEX ix_application_document_document_type_code ON admission.application_document (document_type_code);

CREATE INDEX ix_application_document_file_id ON admission.application_document (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_application_document_verified_by_user_id ON admission.application_document (verified_by_user_id)
WHERE
    verified_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- application_assessment — entrance tests and interviews
-- -----------------------------------------------------------------------------
CREATE TABLE admission.application_assessment (
    application_assessment_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    application_id uuid NOT NULL REFERENCES admission.application (application_id) ON DELETE CASCADE,
    assessor_staff_id uuid REFERENCES hr.staff (staff_id),
    room_id uuid REFERENCES core.room (room_id),
    assessment_type varchar(20) NOT NULL,
    scheduled_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    slot tstzrange GENERATED ALWAYS AS (
        tstzrange (scheduled_at, ends_at, '[)')
    ) STORED,
    status admission.assessment_status NOT NULL DEFAULT 'scheduled',
    score numeric(5, 2),
    max_score numeric(5, 2),
    result varchar(20),
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_application_assessment_type CHECK (
        assessment_type IN (
            'entrance_test',
            'interview',
            'aptitude_test',
            'portfolio_review'
        )
    ),
    CONSTRAINT ck_application_assessment_times CHECK (ends_at > scheduled_at),
    CONSTRAINT ck_application_assessment_max_score CHECK (max_score > 0),
    CONSTRAINT ck_application_assessment_score CHECK (
        score IS NULL
        OR (
            max_score IS NOT NULL
            AND score BETWEEN 0 AND max_score
        )
    ),
    CONSTRAINT ck_application_assessment_result CHECK (
        result IN (
            'pass',
            'fail',
            'recommended',
            'not_recommended',
            'on_hold'
        )
    ),
    CONSTRAINT ck_application_assessment_completed CHECK (
        status <> 'completed'
        OR result IS NOT NULL
    ),
    CONSTRAINT ex_application_assessment_assessor_overlap EXCLUDE USING gist (
        assessor_staff_id
        WITH
            =,
            slot
        WITH
            &&
    )
    WHERE (status = 'scheduled'),
        CONSTRAINT ex_application_assessment_room_overlap EXCLUDE USING gist (
            room_id
            WITH
                =,
                slot
            WITH
                &&
        )
    WHERE (
            status = 'scheduled'
            AND assessment_type = 'interview'
        )
);

COMMENT ON TABLE admission.application_assessment IS 'Entrance test, interview, aptitude test or portfolio review of an applicant, with slot, assessor, room, score and result. An assessor never has two scheduled slots that overlap; interview rooms are not double-booked (group entrance tests share a room).';

COMMENT ON COLUMN admission.application_assessment.assessor_staff_id IS 'Teacher or principal who runs the test or interview.';

COMMENT ON COLUMN admission.application_assessment.room_id IS 'Venue on the cycle''s campus (trg_application_assessment_check).';

COMMENT ON COLUMN admission.application_assessment.assessment_type IS 'entrance_test, interview, aptitude_test or portfolio_review.';

COMMENT ON COLUMN admission.application_assessment.slot IS 'Generated: tstzrange(scheduled_at, ends_at, ''[)''); used by the assessor and room exclusion constraints.';

COMMENT ON COLUMN admission.application_assessment.status IS 'Module ENUM admission.assessment_status; only scheduled slots block the assessor and room.';

COMMENT ON COLUMN admission.application_assessment.score IS 'Points scored, never above max_score; NULL for interviews graded only by result.';

COMMENT ON COLUMN admission.application_assessment.result IS 'pass, fail, recommended, not_recommended or on_hold; required once completed.';

CREATE INDEX ix_application_assessment_application_id ON admission.application_assessment (application_id);

CREATE INDEX ix_application_assessment_assessor_staff_id ON admission.application_assessment (
    assessor_staff_id,
    scheduled_at
)
WHERE
    assessor_staff_id IS NOT NULL;

CREATE INDEX ix_application_assessment_room_id ON admission.application_assessment (room_id)
WHERE
    room_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- application_status_history — append-only log of status changes
-- -----------------------------------------------------------------------------
CREATE TABLE admission.application_status_history (
    application_status_history_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    application_id uuid NOT NULL REFERENCES admission.application (application_id) ON DELETE CASCADE,
    from_status admission.application_status,
    to_status admission.application_status NOT NULL,
    changed_at timestamptz NOT NULL DEFAULT now(),
    changed_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    CONSTRAINT ck_application_status_history_change CHECK (
        from_status IS DISTINCT FROM to_status
    )
);

COMMENT ON TABLE admission.application_status_history IS 'Append-only timeline of an application''s status changes, written by trg_application_after on every status update (plus the rows a data migration inserts). Shown to staff and, without remarks, in the parent portal.';

COMMENT ON COLUMN admission.application_status_history.from_status IS 'Status before the change; NULL for the initial state (draft created, or a migrated application).';

COMMENT ON COLUMN admission.application_status_history.changed_by_user_id IS 'Login that made the change (app.user_id of the transaction); NULL for system jobs such as offer expiry.';

COMMENT ON COLUMN admission.application_status_history.remarks IS 'Decision remarks or reason captured with the change (internal).';

CREATE INDEX ix_application_status_history_application_id ON admission.application_status_history (application_id, changed_at);

CREATE INDEX ix_application_status_history_changed_by_user_id ON admission.application_status_history (changed_by_user_id)
WHERE
    changed_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Cross-row rule: an inquiry's program runs on the inquiry's campus
-- -----------------------------------------------------------------------------
CREATE FUNCTION admission.tg_inquiry_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_campus uuid;
BEGIN
    IF NEW.program_id IS NOT NULL THEN
        SELECT prg.campus_id INTO v_campus FROM academic.program prg WHERE prg.program_id = NEW.program_id;
        IF v_campus <> NEW.campus_id THEN
            RAISE EXCEPTION 'Program % is not run on the campus of inquiry %', NEW.program_id, NEW.inquiry_no
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION admission.tg_inquiry_check () IS 'BEFORE INSERT/UPDATE on inquiry: the program of interest must run on the inquiry''s campus.';

CREATE TRIGGER trg_inquiry_check
    BEFORE INSERT OR UPDATE OF campus_id, program_id ON admission.inquiry
    FOR EACH ROW EXECUTE FUNCTION admission.tg_inquiry_check();

-- -----------------------------------------------------------------------------
-- Cross-row rule: a cycle's campus is its program's campus
-- -----------------------------------------------------------------------------
CREATE FUNCTION admission.tg_admission_cycle_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_campus uuid;
BEGIN
    SELECT prg.campus_id INTO v_campus FROM academic.program prg WHERE prg.program_id = NEW.program_id;
    IF v_campus <> NEW.campus_id THEN
        RAISE EXCEPTION 'Program % is run on another campus than cycle %', NEW.program_id, NEW.code
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION admission.tg_admission_cycle_check () IS 'BEFORE INSERT/UPDATE on admission_cycle: campus_id must equal academic.program.campus_id.';

CREATE TRIGGER trg_admission_cycle_check
    BEFORE INSERT OR UPDATE OF campus_id, program_id ON admission.admission_cycle
    FOR EACH ROW EXECUTE FUNCTION admission.tg_admission_cycle_check();

-- -----------------------------------------------------------------------------
-- Cross-row rule: seats belong to the cycle's program and never drop below the
-- places already offered
-- -----------------------------------------------------------------------------
CREATE FUNCTION admission.tg_admission_cycle_seat_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_committed int;
BEGIN
    IF NOT EXISTS (SELECT 1
                   FROM admission.admission_cycle cyc
                   JOIN academic.grade_level grl ON grl.program_id = cyc.program_id
                   WHERE cyc.admission_cycle_id = NEW.admission_cycle_id
                     AND grl.grade_level_id = NEW.grade_level_id) THEN
        RAISE EXCEPTION 'Grade level % is not part of the program of cycle %', NEW.grade_level_id, NEW.admission_cycle_id
            USING ERRCODE = 'check_violation';
    END IF;
    SELECT count(*) INTO v_committed
    FROM admission.application app
    WHERE app.admission_cycle_id = NEW.admission_cycle_id
      AND app.grade_level_id = NEW.grade_level_id
      AND app.status IN ('offered', 'accepted', 'enrolled');
    IF v_committed > NEW.seats_total - NEW.seats_reserved THEN
        RAISE EXCEPTION 'Cannot set % open seats: % offers are already committed for this grade',
            NEW.seats_total - NEW.seats_reserved, v_committed
            USING ERRCODE = 'check_violation', HINT = 'over_capacity';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION admission.tg_admission_cycle_seat_check () IS 'BEFORE INSERT/UPDATE on admission_cycle_seat: the grade level must belong to the cycle''s program, and open seats (total - reserved) may not fall below offered + accepted + enrolled applications (API: 409 over_capacity).';

CREATE TRIGGER trg_admission_cycle_seat_check
    BEFORE INSERT OR UPDATE ON admission.admission_cycle_seat
    FOR EACH ROW EXECUTE FUNCTION admission.tg_admission_cycle_seat_check();

-- -----------------------------------------------------------------------------
-- Cross-row rule: application workflow (seats, age, window, transitions, offers)
-- -----------------------------------------------------------------------------
CREATE FUNCTION admission.tg_application_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_cycle      admission.admission_cycle%ROWTYPE;
    v_seat       admission.admission_cycle_seat%ROWTYPE;
    v_year_start date;
    v_dob        date;
    v_min_age    smallint;
    v_committed  int;
    v_rank       smallint;
    v_old        admission.application_status;
BEGIN
    SELECT * INTO v_cycle FROM admission.admission_cycle cyc WHERE cyc.admission_cycle_id = NEW.admission_cycle_id;
    SELECT * INTO v_seat FROM admission.admission_cycle_seat seat
    WHERE seat.admission_cycle_id = NEW.admission_cycle_id AND seat.grade_level_id = NEW.grade_level_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cycle % offers no seats for grade level %', v_cycle.code, NEW.grade_level_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'INSERT' THEN
        v_old := NULL;
        IF NOT NEW.is_fee_waived AND NEW.application_fee_amount = 0 THEN
            NEW.application_fee_amount := v_cycle.application_fee_amount;
        END IF;
    ELSE
        v_old := OLD.status;
    END IF;

    -- Age eligibility on the first day of the cycle's academic year.
    IF TG_OP = 'INSERT' OR NEW.applicant_person_id IS DISTINCT FROM OLD.applicant_person_id
       OR NEW.grade_level_id IS DISTINCT FROM OLD.grade_level_id THEN
        SELECT yr.start_date INTO v_year_start FROM academic.academic_year yr
        WHERE yr.academic_year_id = v_cycle.academic_year_id;
        SELECT per.date_of_birth INTO v_dob FROM people.person per WHERE per.person_id = NEW.applicant_person_id;
        SELECT grl.min_entry_age_years INTO v_min_age FROM academic.grade_level grl
        WHERE grl.grade_level_id = NEW.grade_level_id;
        IF v_dob IS NOT NULL AND v_min_age IS NOT NULL AND core.fn_age_on(v_dob, v_year_start) < v_min_age THEN
            RAISE EXCEPTION 'Applicant is % on %, below the minimum entry age % of the grade level',
                core.fn_age_on(v_dob, v_year_start), v_year_start, v_min_age
                USING ERRCODE = 'check_violation', HINT = 'age_ineligible';
        END IF;
    END IF;

    IF NEW.status IS DISTINCT FROM v_old THEN
        -- Transition table (inserts may start in any state so paper and legacy
        -- applications can be migrated; the API itself only creates drafts).
        IF TG_OP = 'UPDATE' AND NOT (
               (v_old = 'draft'                AND NEW.status IN ('submitted', 'withdrawn'))
            OR (v_old = 'submitted'            AND NEW.status IN ('under_review', 'rejected', 'withdrawn'))
            OR (v_old = 'under_review'         AND NEW.status IN ('assessment_scheduled', 'offered', 'waitlisted', 'rejected', 'withdrawn'))
            OR (v_old = 'assessment_scheduled' AND NEW.status IN ('under_review', 'offered', 'waitlisted', 'rejected', 'withdrawn'))
            OR (v_old = 'waitlisted'           AND NEW.status IN ('offered', 'rejected', 'withdrawn'))
            OR (v_old = 'offered'              AND NEW.status IN ('accepted', 'withdrawn'))
            OR (v_old = 'accepted'             AND NEW.status IN ('enrolled', 'withdrawn'))) THEN
            RAISE EXCEPTION 'Application % cannot move from % to %', NEW.application_no, v_old, NEW.status
                USING ERRCODE = 'check_violation', HINT = 'invalid_transition';
        END IF;

        -- Submission: only while the cycle is open and inside its window.
        IF NEW.status = 'submitted' AND (v_old IS NULL OR v_old = 'draft') THEN
            NEW.submitted_at := coalesce(NEW.submitted_at, now());
            IF v_cycle.status <> 'open' OR NOT (v_cycle.application_window @> NEW.submitted_at::date) THEN
                RAISE EXCEPTION 'Cycle % is not accepting applications on %', v_cycle.code, NEW.submitted_at::date
                    USING ERRCODE = 'check_violation', HINT = 'cycle_closed';
            END IF;
        END IF;

        IF TG_OP = 'UPDATE' THEN
            -- Decisions.
            IF NEW.status IN ('offered', 'waitlisted', 'rejected') THEN
                NEW.decided_at := CASE WHEN NEW.decided_at IS DISTINCT FROM OLD.decided_at
                                       THEN NEW.decided_at ELSE now() END;
                NEW.decided_by_user_id := coalesce(core.fn_current_user_id(), NEW.decided_by_user_id);
            END IF;
            -- Waitlist: last place when no rank is given, within the waitlist limit.
            IF NEW.status = 'waitlisted' THEN
                IF NEW.waitlist_rank IS NULL THEN
                    SELECT coalesce(max(app.waitlist_rank), 0) + 1 INTO v_rank
                    FROM admission.application app
                    WHERE app.admission_cycle_id = NEW.admission_cycle_id
                      AND app.grade_level_id = NEW.grade_level_id
                      AND app.status = 'waitlisted'
                      AND app.application_id <> NEW.application_id;
                    NEW.waitlist_rank := v_rank;
                END IF;
                IF NEW.waitlist_rank > v_seat.waitlist_limit THEN
                    RAISE EXCEPTION 'Waitlist of cycle % is full (limit %)', v_cycle.code, v_seat.waitlist_limit
                        USING ERRCODE = 'check_violation', HINT = 'waitlist_full';
                END IF;
            ELSE
                NEW.waitlist_rank := NULL;
            END IF;
            -- Offers: seats left, documents verified, expiry defaulted.
            IF NEW.status = 'offered' THEN
                SELECT count(*) INTO v_committed
                FROM admission.application app
                WHERE app.admission_cycle_id = NEW.admission_cycle_id
                  AND app.grade_level_id = NEW.grade_level_id
                  AND app.status IN ('offered', 'accepted', 'enrolled')
                  AND app.application_id <> NEW.application_id;
                IF v_committed >= v_seat.seats_total - v_seat.seats_reserved THEN
                    RAISE EXCEPTION 'No open seats left for this grade in cycle % (% of % committed)',
                        v_cycle.code, v_committed, v_seat.seats_total - v_seat.seats_reserved
                        USING ERRCODE = 'check_violation', HINT = 'over_capacity';
                END IF;
                IF EXISTS (SELECT 1 FROM admission.application_document doc
                           WHERE doc.application_id = NEW.application_id
                             AND doc.is_required AND doc.status <> 'verified') THEN
                    RAISE EXCEPTION 'Application % still has required documents that are not verified', NEW.application_no
                        USING ERRCODE = 'check_violation', HINT = 'documents_pending';
                END IF;
                IF NEW.offer_expires_on IS NULL OR NEW.offer_expires_on < NEW.decided_at::date THEN
                    NEW.offer_expires_on := NEW.decided_at::date + v_cycle.offer_validity_days;
                END IF;
            END IF;
            -- Offer responses.
            IF v_old = 'offered' THEN
                IF NEW.status = 'accepted' AND current_date > OLD.offer_expires_on THEN
                    RAISE EXCEPTION 'Offer of application % expired on %', NEW.application_no, OLD.offer_expires_on
                        USING ERRCODE = 'check_violation', HINT = 'offer_expired';
                END IF;
                NEW.offer_responded_at := coalesce(NEW.offer_responded_at, now());
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION admission.tg_application_check () IS 'BEFORE INSERT/UPDATE on application: the cycle must offer seats for the grade; minimum entry age on the year''s first day; fee copied from the cycle; status transitions per the module doc; submission only while the cycle is open and inside its window; decision stamps; waitlist rank auto-assigned within the limit; offers need a free seat and verified required documents and get an expiry date; an expired offer cannot be accepted. HINT carries the API problem code (over_capacity, invalid_transition, cycle_closed, documents_pending, offer_expired, waitlist_full, age_ineligible).';

CREATE TRIGGER trg_application_check
    BEFORE INSERT OR UPDATE ON admission.application
    FOR EACH ROW EXECUTE FUNCTION admission.tg_application_check();

-- -----------------------------------------------------------------------------
-- After a status change: history row and inquiry roll-forward
-- -----------------------------------------------------------------------------
CREATE FUNCTION admission.tg_application_after() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
        INSERT INTO admission.application_status_history
            (application_id, from_status, to_status, changed_at, changed_by_user_id, remarks)
        VALUES
            (NEW.application_id, OLD.status, NEW.status, now(), core.fn_current_user_id(),
             CASE WHEN NEW.status IN ('offered', 'waitlisted', 'rejected') THEN NEW.decision_remarks END);
    END IF;
    IF NEW.inquiry_id IS NOT NULL THEN
        IF NEW.status = 'enrolled' THEN
            UPDATE admission.inquiry inq SET status = 'converted'
            WHERE inq.inquiry_id = NEW.inquiry_id AND inq.status <> 'converted';
        ELSIF NEW.status NOT IN ('draft', 'withdrawn', 'rejected') THEN
            UPDATE admission.inquiry inq SET status = 'applied'
            WHERE inq.inquiry_id = NEW.inquiry_id AND inq.status IN ('new', 'contacted', 'visit_scheduled');
        END IF;
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION admission.tg_application_after () IS 'AFTER INSERT/UPDATE on application: logs every status change to application_status_history and moves the source inquiry to applied (live application) or converted (enrolled).';

CREATE TRIGGER trg_application_after
    AFTER INSERT OR UPDATE OF status, inquiry_id ON admission.application
    FOR EACH ROW EXECUTE FUNCTION admission.tg_application_after();

-- -----------------------------------------------------------------------------
-- Follow-ups roll the inquiry forward
-- -----------------------------------------------------------------------------
CREATE FUNCTION admission.tg_inquiry_follow_up_sync() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE admission.inquiry inq
    SET status = CASE WHEN inq.status = 'new' THEN 'contacted'::admission.inquiry_status ELSE inq.status END,
        next_follow_up_on = NEW.next_follow_up_on
    WHERE inq.inquiry_id = NEW.inquiry_id;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION admission.tg_inquiry_follow_up_sync () IS 'AFTER INSERT on inquiry_follow_up: a new inquiry becomes contacted and takes the follow-up''s next_follow_up_on.';

CREATE TRIGGER trg_inquiry_follow_up_sync
    AFTER INSERT ON admission.inquiry_follow_up
    FOR EACH ROW EXECUTE FUNCTION admission.tg_inquiry_follow_up_sync();

-- -----------------------------------------------------------------------------
-- Cross-row rule: assessment rooms are on the cycle's campus
-- -----------------------------------------------------------------------------
CREATE FUNCTION admission.tg_application_assessment_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_cycle_campus uuid;
    v_room_campus  uuid;
BEGIN
    IF NEW.room_id IS NOT NULL THEN
        SELECT cyc.campus_id INTO v_cycle_campus
        FROM admission.application app
        JOIN admission.admission_cycle cyc ON cyc.admission_cycle_id = app.admission_cycle_id
        WHERE app.application_id = NEW.application_id;
        SELECT rm.campus_id INTO v_room_campus FROM core.room rm WHERE rm.room_id = NEW.room_id;
        IF v_room_campus <> v_cycle_campus THEN
            RAISE EXCEPTION 'Room % is not on the campus of the admission cycle', NEW.room_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION admission.tg_application_assessment_check () IS 'BEFORE INSERT/UPDATE on application_assessment: the room must be on the campus of the application''s cycle.';

CREATE TRIGGER trg_application_assessment_check
    BEFORE INSERT OR UPDATE OF application_id, room_id ON admission.application_assessment
    FOR EACH ROW EXECUTE FUNCTION admission.tg_application_assessment_check();

-- -----------------------------------------------------------------------------
-- Nightly job: withdraw offers whose acceptance deadline has passed
-- -----------------------------------------------------------------------------
CREATE FUNCTION admission.fn_expire_offers(p_on date DEFAULT current_date) RETURNS int
    LANGUAGE plpgsql
AS $$
DECLARE
    v_count int;
BEGIN
    UPDATE admission.application app
    SET status = 'withdrawn',
        decision_remarks = coalesce(app.decision_remarks || ' ', '') || '[Offer lapsed on ' || app.offer_expires_on || ']'
    WHERE app.status = 'offered'
      AND app.offer_expires_on < p_on;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$;

COMMENT ON FUNCTION admission.fn_expire_offers (date) IS 'Scheduled daily: offers not accepted by offer_expires_on become withdrawn (history rows are written by trg_application_after with changed_by_user_id NULL), freeing the seat for the next waitlisted applicant. Returns the number of lapsed offers.';

-- =============================================================================
-- 17 · sis — students, guardian links, enrollments, course registrations, houses
-- Module doc: docs/modules/17-sis.md
-- Depends on: core (campus), people (person, guardian, relationship_type),
--             docs (file, issued_certificate), hr (staff), academic (academic_year,
--             term, program, grade_level, section, course, course_offering,
--             course_prerequisite), admission (application), iam (app_user).
-- Shared ENUMs used: sis.student_status, sis.enrollment_status,
--                    sis.registration_status, core.approval_status (02_types.sql).
-- Private ENUM: sis.transfer_direction.
--
-- Derivation path for a student's current program and grade level (pinned for
-- partner, finance, exam and comms): the single student_enrollment row with
-- status = 'enrolled' (uix_student_enrollment_active) carries program_id and
-- grade_level_id directly; section_id → academic.section gives the class.
-- The composite FK (grade_level_id, program_id) guarantees the grade level
-- belongs to the program. View sis.v_student_current exposes the result.
-- =============================================================================

CREATE TYPE sis.transfer_direction AS ENUM ('incoming', 'outgoing');

COMMENT ON TYPE sis.transfer_direction IS 'Direction of a school transfer: incoming (student joins from another school) or outgoing (student leaves for another school).';

-- -----------------------------------------------------------------------------
-- house — pastoral and sports houses of a campus (Oak, Maple …)
-- -----------------------------------------------------------------------------
CREATE TABLE sis.house (
    house_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    code core.code NOT NULL,
    name text NOT NULL,
    color_hex varchar(7),
    motto text,
    house_master_staff_id uuid REFERENCES hr.staff (staff_id),
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_house_campus_code UNIQUE (campus_id, code),
    CONSTRAINT uq_house_campus_name UNIQUE (campus_id, name),
    CONSTRAINT uq_house_house_id_campus_id UNIQUE (house_id, campus_id),
    CONSTRAINT ck_house_color_hex CHECK (
        color_hex ~ '^#[0-9a-fA-F]{6}$'
    )
);

COMMENT ON TABLE sis.house IS 'Pastoral and sports house of a campus (e.g. Oak, Maple, Cedar, Willow). Students of the campus are assigned to at most one house; house points come from discipline merits and events.';

COMMENT ON COLUMN sis.house.code IS 'Short house code, unique per campus (OAK, MAPLE …).';

COMMENT ON COLUMN sis.house.color_hex IS 'House colour as #RRGGBB, used on badges, ID cards and the house-points board.';

COMMENT ON COLUMN sis.house.house_master_staff_id IS 'Teacher in charge of the house (house master or mistress).';

COMMENT ON COLUMN sis.house.is_active IS 'False when the house is retired; retired houses keep their history but take no new students.';

CREATE INDEX ix_house_house_master_staff_id ON sis.house (house_master_staff_id)
WHERE
    house_master_staff_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- student — student role of a person (1:1 with people.person)
-- -----------------------------------------------------------------------------
CREATE TABLE sis.student (
    student_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    application_id uuid REFERENCES admission.application (application_id),
    house_id uuid,
    admission_no varchar(30) NOT NULL,
    admitted_on date NOT NULL,
    cohort_year smallint NOT NULL,
    status sis.student_status NOT NULL DEFAULT 'active',
    left_on date,
    leaving_reason text,
    graduated_on date,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT uq_student_person_id UNIQUE (person_id),
    CONSTRAINT uq_student_admission_no UNIQUE (admission_no),
    CONSTRAINT uq_student_application_id UNIQUE (application_id),
    CONSTRAINT uq_student_student_id_campus_id UNIQUE (student_id, campus_id),
    CONSTRAINT fk_student_house_campus FOREIGN KEY (house_id, campus_id) REFERENCES sis.house (house_id, campus_id),
    CONSTRAINT ck_student_cohort_year CHECK (
        cohort_year BETWEEN 1950 AND 2100
    ),
    CONSTRAINT ck_student_cohort_admitted CHECK (
        cohort_year >= extract(
            year
            FROM admitted_on
        )::int - 1
    ),
    CONSTRAINT ck_student_left CHECK (
        status NOT IN ('withdrawn', 'transferred')
        OR left_on IS NOT NULL
    ),
    CONSTRAINT ck_student_left_on CHECK (left_on >= admitted_on),
    CONSTRAINT ck_student_graduated CHECK (
        (status = 'graduated') = (graduated_on IS NOT NULL)
    ),
    CONSTRAINT ck_student_graduated_on CHECK (graduated_on > admitted_on)
);

COMMENT ON TABLE sis.student IS 'Student role of a person: one row per admitted learner, created from an accepted admission application or by direct admission. Soft-deleted via deleted_at; graduated students also get alumni.alumnus.';

COMMENT ON COLUMN sis.student.person_id IS 'The person who is the student (1:1). Name, birth date and contacts live on people.person.';

COMMENT ON COLUMN sis.student.campus_id IS 'Home campus of the student; enrollments and house must belong to the same campus.';

COMMENT ON COLUMN sis.student.application_id IS 'Accepted admission application the student was created from (NULL for direct or legacy admissions). Inserting a student moves the application to status enrolled (trg_student_from_application).';

COMMENT ON COLUMN sis.student.house_id IS 'House of the student; composite FK fk_student_house_campus keeps it on the student''s campus. NULL on campuses without houses (City campus).';

COMMENT ON COLUMN sis.student.admission_no IS 'Unique admission number printed on ID cards and certificates, e.g. GWN-2020-0014 (campus, year, serial).';

COMMENT ON COLUMN sis.student.admitted_on IS 'Date of first admission to the school.';

COMMENT ON COLUMN sis.student.cohort_year IS 'Year the student''s cohort started (normally the admission year); used for batch reports and alumni class years.';

COMMENT ON COLUMN sis.student.status IS 'Lifecycle state (active, on_leave, suspended, withdrawn, transferred, graduated). Every change is logged in student_status_history by trg_student_status_history; graduated students also get alumni.alumnus.';

COMMENT ON COLUMN sis.student.left_on IS 'Last day at school for withdrawn or transferred students (required for those statuses).';

COMMENT ON COLUMN sis.student.leaving_reason IS 'Reason recorded when the student withdraws or transfers out.';

COMMENT ON COLUMN sis.student.graduated_on IS 'Graduation date; set if and only if status = graduated.';

CREATE INDEX ix_student_campus_id_status ON sis.student (campus_id, status)
WHERE
    deleted_at IS NULL;

CREATE INDEX ix_student_house_id ON sis.student (house_id)
WHERE
    house_id IS NOT NULL;

CREATE INDEX ix_student_cohort_year ON sis.student (cohort_year);

-- -----------------------------------------------------------------------------
-- student_guardian — guardian links with pickup, fee and contact flags
-- -----------------------------------------------------------------------------
CREATE TABLE sis.student_guardian (
    student_guardian_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id) ON DELETE CASCADE,
    guardian_id uuid NOT NULL REFERENCES people.guardian (guardian_id),
    relationship_type_code core.code NOT NULL REFERENCES people.relationship_type (relationship_type_code) ON UPDATE CASCADE,
    is_primary boolean NOT NULL DEFAULT false,
    can_pickup boolean NOT NULL DEFAULT true,
    receives_communications boolean NOT NULL DEFAULT true,
    lives_with_student boolean NOT NULL DEFAULT true,
    has_legal_custody boolean NOT NULL DEFAULT true,
    is_fee_payer boolean NOT NULL DEFAULT false,
    is_emergency_contact boolean NOT NULL DEFAULT true,
    contact_priority smallint NOT NULL DEFAULT 1,
    valid_from date NOT NULL DEFAULT current_date,
    valid_to date,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_student_guardian_student_guardian UNIQUE (student_id, guardian_id),
    CONSTRAINT ck_student_guardian_valid CHECK (valid_to >= valid_from),
    CONSTRAINT ck_student_guardian_contact_priority CHECK (
        contact_priority BETWEEN 1 AND 9
    ),
    CONSTRAINT ck_student_guardian_primary_current CHECK (
        NOT is_primary
        OR valid_to IS NULL
    )
);

COMMENT ON TABLE sis.student_guardian IS 'Link between a student and a guardian with the relationship and the permissions the guardian holds (pickup, communications, custody, fee payer). A link ends by setting valid_to; rows are not deleted.';

COMMENT ON COLUMN sis.student_guardian.relationship_type_code IS 'How the guardian is related to the student (father, mother, legal_guardian …); must be a guardian-eligible relationship type.';

COMMENT ON COLUMN sis.student_guardian.is_primary IS 'Primary guardian: first contact and default recipient of report cards and invoices. At most one current primary per student (uix_student_guardian_primary).';

COMMENT ON COLUMN sis.student_guardian.can_pickup IS 'Guardian is authorised to collect the student from school. The gate and transport desks treat a guardian as authorised only when can_pickup AND valid_to IS NULL.';

COMMENT ON COLUMN sis.student_guardian.receives_communications IS 'Guardian receives notices, report cards and alerts (comms audiences of type person resolve through this flag).';

COMMENT ON COLUMN sis.student_guardian.lives_with_student IS 'Guardian shares the student''s home address.';

COMMENT ON COLUMN sis.student_guardian.has_legal_custody IS 'Guardian holds legal custody; when false the guardian may not withdraw the student or sign consents.';

COMMENT ON COLUMN sis.student_guardian.is_fee_payer IS 'Guardian is billed for fees; finance invoices default the bill-to party to the fee payer.';

COMMENT ON COLUMN sis.student_guardian.is_emergency_contact IS 'Guardian may be called in an emergency, in contact_priority order.';

COMMENT ON COLUMN sis.student_guardian.contact_priority IS 'Call order for emergencies (1 = first).';

COMMENT ON COLUMN sis.student_guardian.valid_from IS 'Date the link started (normally the admission date).';

COMMENT ON COLUMN sis.student_guardian.valid_to IS 'Date the link ended (custody change, guardian replaced). NULL = current.';

CREATE INDEX ix_student_guardian_guardian_id ON sis.student_guardian (guardian_id);

CREATE INDEX ix_student_guardian_relationship_type_code ON sis.student_guardian (relationship_type_code);

CREATE UNIQUE INDEX uix_student_guardian_primary ON sis.student_guardian (student_id)
WHERE
    is_primary
    AND valid_to IS NULL;

-- -----------------------------------------------------------------------------
-- student_enrollment — one row per student per academic year (or term)
-- -----------------------------------------------------------------------------
CREATE TABLE sis.student_enrollment (
    student_enrollment_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    term_id uuid,
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    program_id uuid NOT NULL REFERENCES academic.program (program_id),
    grade_level_id uuid NOT NULL,
    section_id uuid,
    roll_no smallint,
    status sis.enrollment_status NOT NULL DEFAULT 'enrolled',
    enrolled_on date NOT NULL,
    exited_on date,
    enrollment_period daterange GENERATED ALWAYS AS (
        daterange (enrolled_on, exited_on, '[)')
    ) STORED,
    promoted_from_enrollment_id uuid,
    is_repeating boolean NOT NULL DEFAULT false,
    exit_reason text,
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_student_enrollment_id_student_id UNIQUE (
        student_enrollment_id,
        student_id
    ),
    CONSTRAINT uq_student_enrollment_promoted_from UNIQUE (promoted_from_enrollment_id),
    CONSTRAINT fk_student_enrollment_term_year FOREIGN KEY (term_id, academic_year_id) REFERENCES academic.term (term_id, academic_year_id),
    CONSTRAINT fk_student_enrollment_grade_level_program FOREIGN KEY (grade_level_id, program_id) REFERENCES academic.grade_level (grade_level_id, program_id),
    CONSTRAINT fk_student_enrollment_section_year FOREIGN KEY (section_id, academic_year_id) REFERENCES academic.section (section_id, academic_year_id),
    CONSTRAINT fk_student_enrollment_promoted_from FOREIGN KEY (
        promoted_from_enrollment_id,
        student_id
    ) REFERENCES sis.student_enrollment (
        student_enrollment_id,
        student_id
    ),
    CONSTRAINT fk_student_enrollment_student_campus FOREIGN KEY (student_id, campus_id) REFERENCES sis.student (student_id, campus_id),
    CONSTRAINT ck_student_enrollment_exit CHECK (
        status = 'enrolled'
        OR exited_on IS NOT NULL
    ),
    CONSTRAINT ck_student_enrollment_open CHECK (
        status <> 'enrolled'
        OR exited_on IS NULL
    ),
    CONSTRAINT ck_student_enrollment_dates CHECK (exited_on > enrolled_on),
    CONSTRAINT ck_student_enrollment_roll_no CHECK (roll_no BETWEEN 1 AND 999),
    CONSTRAINT ck_student_enrollment_not_self CHECK (
        promoted_from_enrollment_id <> student_enrollment_id
    ),
    CONSTRAINT ex_student_enrollment_overlap EXCLUDE USING gist (
        student_id
        WITH
            =,
            enrollment_period
        WITH
            &&
    )
);

COMMENT ON TABLE sis.student_enrollment IS 'Placement of a student in a program, grade level and (optionally) section for an academic year (K-12, term_id NULL) or a term (higher-ed semester). Exactly one enrollment per student is enrolled at a time; periods never overlap (ex_student_enrollment_overlap). Promotion closes the row and links the next one via promoted_from_enrollment_id.';

COMMENT ON COLUMN sis.student_enrollment.term_id IS 'Term or semester of the enrollment for term-based programs; NULL = full academic year. Composite FK keeps the term inside academic_year_id.';

COMMENT ON COLUMN sis.student_enrollment.campus_id IS 'Campus of the enrollment; must equal the student''s campus (fk_student_enrollment_student_campus) and the section''s campus (trg_student_enrollment_check).';

COMMENT ON COLUMN sis.student_enrollment.program_id IS 'Program the student is enrolled in (PRI, MID, BSC-CS). Current program of a student = program_id of the row with status enrolled.';

COMMENT ON COLUMN sis.student_enrollment.grade_level_id IS 'Grade level or semester within program_id; composite FK fk_student_enrollment_grade_level_program guarantees it belongs to the program.';

COMMENT ON COLUMN sis.student_enrollment.section_id IS 'Section or cohort of the academic year (7-B, CS-2025); NULL for historical rows or programs without sections. Must match grade_level_id and campus_id.';

COMMENT ON COLUMN sis.student_enrollment.roll_no IS 'Roll number within the section, unique among enrolled students of the section (uix_student_enrollment_section_roll).';

COMMENT ON COLUMN sis.student_enrollment.status IS 'enrolled (current), promoted (moved to the next grade), detained (repeats the grade), completed (finished the program), transferred (moved to another section or school), withdrawn.';

COMMENT ON COLUMN sis.student_enrollment.enrolled_on IS 'First day of this placement.';

COMMENT ON COLUMN sis.student_enrollment.exited_on IS 'Day the placement ended (exclusive upper bound of enrollment_period); NULL while enrolled, required for every other status.';

COMMENT ON COLUMN sis.student_enrollment.enrollment_period IS 'Generated: daterange(enrolled_on, exited_on, ''[)''). Unbounded while the enrollment is open. Used by ex_student_enrollment_overlap.';

COMMENT ON COLUMN sis.student_enrollment.promoted_from_enrollment_id IS 'Previous enrollment of the same student this row continues (promotion, detention or section transfer). Composite FK keeps it on the same student.';

COMMENT ON COLUMN sis.student_enrollment.is_repeating IS 'True when the student repeats the grade level after a detention.';

COMMENT ON COLUMN sis.student_enrollment.exit_reason IS 'Why the enrollment ended early (transfer, withdrawal, section change).';

CREATE UNIQUE INDEX uix_student_enrollment_active ON sis.student_enrollment (student_id)
WHERE
    status = 'enrolled';

CREATE UNIQUE INDEX uix_student_enrollment_section_roll ON sis.student_enrollment (section_id, roll_no)
WHERE
    status = 'enrolled'
    AND roll_no IS NOT NULL;

CREATE INDEX ix_student_enrollment_student_id_enrolled_on ON sis.student_enrollment (student_id, enrolled_on DESC);

CREATE INDEX ix_student_enrollment_academic_year_id ON sis.student_enrollment (academic_year_id);

CREATE INDEX ix_student_enrollment_term_id ON sis.student_enrollment (term_id)
WHERE
    term_id IS NOT NULL;

CREATE INDEX ix_student_enrollment_campus_id ON sis.student_enrollment (campus_id);

CREATE INDEX ix_student_enrollment_program_id ON sis.student_enrollment (program_id);

CREATE INDEX ix_student_enrollment_grade_level_id ON sis.student_enrollment (grade_level_id);

CREATE INDEX ix_student_enrollment_section_id_status ON sis.student_enrollment (section_id, status);

-- -----------------------------------------------------------------------------
-- course_registration — credit-course registration of a higher-ed student
-- -----------------------------------------------------------------------------
CREATE TABLE sis.course_registration (
    course_registration_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_enrollment_id uuid NOT NULL,
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id),
    status sis.registration_status NOT NULL DEFAULT 'registered',
    registered_at timestamptz NOT NULL DEFAULT now(),
    credits_attempted numeric(4, 1),
    is_audit boolean NOT NULL DEFAULT false,
    dropped_at timestamptz,
    drop_reason text,
    completed_on date,
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_course_registration_student_offering UNIQUE (
        student_id,
        course_offering_id
    ),
    CONSTRAINT fk_course_registration_enrollment FOREIGN KEY (
        student_enrollment_id,
        student_id
    ) REFERENCES sis.student_enrollment (
        student_enrollment_id,
        student_id
    ),
    CONSTRAINT ck_course_registration_credits CHECK (
        credits_attempted >= 0
        AND credits_attempted <= 30
    ),
    CONSTRAINT ck_course_registration_dropped CHECK (
        (status = 'dropped') = (dropped_at IS NOT NULL)
    ),
    CONSTRAINT ck_course_registration_dropped_at CHECK (dropped_at >= registered_at),
    CONSTRAINT ck_course_registration_completed CHECK (
        (status = 'completed') = (completed_on IS NOT NULL)
    )
);

COMMENT ON TABLE sis.course_registration IS 'Registration of a student (through the current enrollment) in a course offering, mainly for credit-based higher-ed programs. Credit load per term is capped by academic.program.max_credits_per_term and prerequisites are enforced (trg_course_registration_check). Dropped rows are kept.';

COMMENT ON COLUMN sis.course_registration.student_enrollment_id IS 'Enrollment (term placement) the registration belongs to; the composite FK fk_course_registration_enrollment keeps student_id consistent with it.';

COMMENT ON COLUMN sis.course_registration.student_id IS 'Redundant copy of the enrollment''s student for uniqueness and fast lookups (§7.8).';

COMMENT ON COLUMN sis.course_registration.status IS 'registered (active), dropped (withdrawn from the course; credits no longer count), completed (final result published).';

COMMENT ON COLUMN sis.course_registration.credits_attempted IS 'Credits the registration counts towards the term load; defaults to academic.course.credits. 0 for audit registrations.';

COMMENT ON COLUMN sis.course_registration.is_audit IS 'Audit (non-credit) registration: attends but earns no credit or grade.';

COMMENT ON COLUMN sis.course_registration.dropped_at IS 'When the course was dropped; set if and only if status = dropped.';

COMMENT ON COLUMN sis.course_registration.completed_on IS 'Date the result was finalised; set if and only if status = completed.';

COMMENT ON COLUMN sis.course_registration.approved_by_user_id IS 'Academic advisor or HOD who approved the registration; an approval overrides missing prerequisites and the credit cap.';

CREATE INDEX ix_course_registration_student_enrollment_id ON sis.course_registration (student_enrollment_id);

CREATE INDEX ix_course_registration_course_offering_id_status ON sis.course_registration (course_offering_id, status);

CREATE INDEX ix_course_registration_approved_by_user_id ON sis.course_registration (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- student_status_history — append-only log of student status changes
-- -----------------------------------------------------------------------------
CREATE TABLE sis.student_status_history (
    student_status_history_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id) ON DELETE CASCADE,
    from_status sis.student_status,
    to_status sis.student_status NOT NULL,
    effective_on date NOT NULL DEFAULT current_date,
    reason text,
    changed_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_student_status_history_changed CHECK (
        from_status IS DISTINCT FROM to_status
    )
);

COMMENT ON TABLE sis.student_status_history IS 'Append-only history of student status changes (active → on_leave → active, active → graduated …). Written by trg_student_status_history on every status update; may also be seeded for legacy changes.';

COMMENT ON COLUMN sis.student_status_history.from_status IS 'Status before the change; NULL for the initial status of a migrated record.';

COMMENT ON COLUMN sis.student_status_history.to_status IS 'Status after the change.';

COMMENT ON COLUMN sis.student_status_history.effective_on IS 'Date the new status took effect (may precede the recording date).';

COMMENT ON COLUMN sis.student_status_history.changed_by_user_id IS 'User who made the change (from app.user_id).';

CREATE INDEX ix_student_status_history_student_id_effective_on ON sis.student_status_history (student_id, effective_on DESC);

CREATE INDEX ix_student_status_history_changed_by_user_id ON sis.student_status_history (changed_by_user_id)
WHERE
    changed_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- student_transfer — incoming and outgoing school transfers
-- -----------------------------------------------------------------------------
CREATE TABLE sis.student_transfer (
    student_transfer_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    direction sis.transfer_direction NOT NULL,
    status core.approval_status NOT NULL DEFAULT 'pending',
    transfer_date date NOT NULL,
    other_school_name text NOT NULL,
    other_school_city text,
    other_school_board text,
    last_grade_completed text,
    reason text,
    incoming_tc_no varchar(40),
    issued_certificate_id uuid REFERENCES docs.issued_certificate (issued_certificate_id),
    requested_by_person_id uuid REFERENCES people.person (person_id),
    decided_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    decided_at timestamptz,
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_student_transfer_issued_certificate_id UNIQUE (issued_certificate_id),
    CONSTRAINT ck_student_transfer_incoming_tc CHECK (
        direction = 'incoming'
        OR incoming_tc_no IS NULL
    ),
    CONSTRAINT ck_student_transfer_certificate CHECK (
        direction = 'outgoing'
        OR issued_certificate_id IS NULL
    ),
    CONSTRAINT ck_student_transfer_decided CHECK (
        (
            status IN ('approved', 'rejected')
        ) = (
            decided_at IS NOT NULL
            AND decided_by_user_id IS NOT NULL
        )
        OR status = 'cancelled'
    )
);

COMMENT ON TABLE sis.student_transfer IS 'School transfer of a student: incoming (joined from another school, with that school''s transfer certificate number) or outgoing (leaving; approval issues a transfer certificate and closes the student and enrollment via trg_student_transfer_apply).';

COMMENT ON COLUMN sis.student_transfer.direction IS 'incoming = joined from other_school_name; outgoing = leaving for other_school_name.';

COMMENT ON COLUMN sis.student_transfer.status IS 'Approval workflow: pending → approved or rejected, or cancelled by the requester. Approving an outgoing transfer sets the student to transferred and closes the active enrollment.';

COMMENT ON COLUMN sis.student_transfer.transfer_date IS 'Joining date (incoming) or last day at school (outgoing).';

COMMENT ON COLUMN sis.student_transfer.other_school_board IS 'Curriculum board or authority of the other school (e.g. State Board, IB, Cambridge).';

COMMENT ON COLUMN sis.student_transfer.last_grade_completed IS 'Last grade completed at the previous school (incoming) or here (outgoing).';

COMMENT ON COLUMN sis.student_transfer.incoming_tc_no IS 'Number of the transfer certificate issued by the previous school (incoming only).';

COMMENT ON COLUMN sis.student_transfer.issued_certificate_id IS 'Transfer certificate issued by this school (docs.issued_certificate of type transfer); outgoing only.';

COMMENT ON COLUMN sis.student_transfer.requested_by_person_id IS 'Guardian or adult student who requested the transfer.';

COMMENT ON COLUMN sis.student_transfer.decided_by_user_id IS 'Registrar or principal who approved or rejected the request.';

CREATE INDEX ix_student_transfer_student_id ON sis.student_transfer (student_id);

CREATE INDEX ix_student_transfer_requested_by_person_id ON sis.student_transfer (requested_by_person_id)
WHERE
    requested_by_person_id IS NOT NULL;

CREATE INDEX ix_student_transfer_decided_by_user_id ON sis.student_transfer (decided_by_user_id)
WHERE
    decided_by_user_id IS NOT NULL;

CREATE INDEX ix_student_transfer_pending ON sis.student_transfer (transfer_date)
WHERE
    status = 'pending';

-- -----------------------------------------------------------------------------
-- previous_education — schooling before admission
-- -----------------------------------------------------------------------------
CREATE TABLE sis.previous_education (
    previous_education_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id) ON DELETE CASCADE,
    institution_name text NOT NULL,
    institution_city text,
    country_code char(2),
    board_or_university text,
    qualification text NOT NULL,
    start_year smallint,
    end_year smallint,
    score_text varchar(40),
    percentage core.percentage,
    medium_of_instruction varchar(40),
    file_id uuid REFERENCES docs.file (file_id),
    is_verified boolean NOT NULL DEFAULT false,
    verified_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    verified_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_previous_education_student_institution_end UNIQUE NULLS NOT DISTINCT (
        student_id,
        institution_name,
        qualification,
        end_year
    ),
    CONSTRAINT ck_previous_education_years CHECK (end_year >= start_year),
    CONSTRAINT ck_previous_education_year_range CHECK (
        start_year BETWEEN 1950 AND 2100
        AND end_year BETWEEN 1950 AND 2100
    ),
    CONSTRAINT ck_previous_education_country CHECK (country_code ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_previous_education_percentage CHECK (percentage BETWEEN 0 AND 100),
    CONSTRAINT ck_previous_education_verified CHECK (
        is_verified = (
            verified_at IS NOT NULL
            AND verified_by_user_id IS NOT NULL
        )
    )
);

COMMENT ON TABLE sis.previous_education IS 'Schooling or study before admission (previous schools, high school diploma): institution, qualification, years and score, optionally backed by a scanned document that the registrar verifies.';

COMMENT ON COLUMN sis.previous_education.country_code IS 'ISO 3166-1 alpha-2 country of the institution.';

COMMENT ON COLUMN sis.previous_education.board_or_university IS 'Examining board or awarding university (State Board, Cambridge, College Board …).';

COMMENT ON COLUMN sis.previous_education.qualification IS 'Grade completed or qualification earned (e.g. Grade 4, High School Diploma).';

COMMENT ON COLUMN sis.previous_education.score_text IS 'Score as printed (GPA 3.8/4.0, A grade, 92%).';

COMMENT ON COLUMN sis.previous_education.percentage IS 'Score normalised to a percentage where possible, for comparisons.';

COMMENT ON COLUMN sis.previous_education.file_id IS 'Scanned report card, marksheet or diploma (docs.file).';

COMMENT ON COLUMN sis.previous_education.is_verified IS 'Registrar has checked the record against the original document; requires verified_by_user_id and verified_at.';

CREATE INDEX ix_previous_education_student_id ON sis.previous_education (student_id);

CREATE INDEX ix_previous_education_file_id ON sis.previous_education (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_previous_education_verified_by_user_id ON sis.previous_education (verified_by_user_id)
WHERE
    verified_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- View: current placement of every student (program, grade level, section)
-- -----------------------------------------------------------------------------
CREATE VIEW sis.v_student_current AS
SELECT
    s.student_id,
    s.person_id,
    s.campus_id,
    s.admission_no,
    p.full_name,
    s.status,
    s.house_id,
    e.student_enrollment_id,
    e.academic_year_id,
    e.term_id,
    e.program_id,
    pr.code AS program_code,
    e.grade_level_id,
    gl.name AS grade_level_name,
    e.section_id,
    sec.code AS section_code,
    e.roll_no
FROM
    sis.student s
    JOIN people.person p ON p.person_id = s.person_id
    LEFT JOIN sis.student_enrollment e ON e.student_id = s.student_id
    AND e.status = 'enrolled'
    LEFT JOIN academic.program pr ON pr.program_id = e.program_id
    LEFT JOIN academic.grade_level gl ON gl.grade_level_id = e.grade_level_id
    LEFT JOIN academic.section sec ON sec.section_id = e.section_id
WHERE
    s.deleted_at IS NULL;

COMMENT ON VIEW sis.v_student_current IS 'One row per (not deleted) student with the current enrollment (status enrolled): program, grade level, section and roll number. Canonical way for other modules (partner, finance, comms) to derive a student''s program and grade level.';

-- -----------------------------------------------------------------------------
-- Business rules
-- -----------------------------------------------------------------------------

-- Student created from an admission application: application must be accepted;
-- it is then moved to enrolled.
CREATE FUNCTION sis.tg_student_from_application() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_status text;
BEGIN
    IF NEW.application_id IS NULL THEN
        RETURN NULL;
    END IF;
    SELECT a.status::text INTO v_status
      FROM admission.application a
     WHERE a.application_id = NEW.application_id;
    IF v_status NOT IN ('accepted', 'enrolled') THEN
        RAISE EXCEPTION 'application % is %, only an accepted application can be enrolled', NEW.application_id, v_status
            USING ERRCODE = 'check_violation';
    END IF;
    UPDATE admission.application a
       SET status = 'enrolled'
     WHERE a.application_id = NEW.application_id
       AND a.status = 'accepted';
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION sis.tg_student_from_application () IS 'AFTER INSERT on sis.student: the linked admission.application must be accepted; it is moved to enrolled.';

CREATE TRIGGER trg_student_from_application
    AFTER INSERT ON sis.student
    FOR EACH ROW EXECUTE FUNCTION sis.tg_student_from_application();

-- Every status change is logged.
CREATE FUNCTION sis.tg_student_status_history() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
        INSERT INTO sis.student_status_history (student_id, from_status, to_status, effective_on, reason, changed_by_user_id)
        VALUES (NEW.student_id, OLD.status, NEW.status,
                coalesce(CASE WHEN NEW.status = 'graduated' THEN NEW.graduated_on END,
                         CASE WHEN NEW.status IN ('withdrawn', 'transferred') THEN NEW.left_on END,
                         current_date),
                NEW.leaving_reason, core.fn_current_user_id());
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION sis.tg_student_status_history () IS 'AFTER UPDATE OF status on sis.student: appends a row to sis.student_status_history (effective date = graduated_on or left_on when relevant).';

CREATE TRIGGER trg_student_status_history
    AFTER UPDATE OF status ON sis.student
    FOR EACH ROW EXECUTE FUNCTION sis.tg_student_status_history();

-- Guardian link sanity: not one's own guardian, relationship must be guardian-eligible.
CREATE FUNCTION sis.tg_student_guardian_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF EXISTS (SELECT 1
                 FROM sis.student s
                 JOIN people.guardian g ON g.person_id = s.person_id
                WHERE s.student_id = NEW.student_id
                  AND g.guardian_id = NEW.guardian_id) THEN
        RAISE EXCEPTION 'a student cannot be linked as their own guardian'
            USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (SELECT 1
                 FROM people.relationship_type rt
                WHERE rt.relationship_type_code = NEW.relationship_type_code
                  AND NOT rt.is_guardian_eligible) THEN
        RAISE EXCEPTION 'relationship % is not guardian-eligible', NEW.relationship_type_code
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION sis.tg_student_guardian_check () IS 'BEFORE INSERT/UPDATE on sis.student_guardian: rejects self-guardianship and relationship types that are not guardian-eligible.';

CREATE TRIGGER trg_student_guardian_check
    BEFORE INSERT OR UPDATE OF student_id, guardian_id, relationship_type_code ON sis.student_guardian
    FOR EACH ROW EXECUTE FUNCTION sis.tg_student_guardian_check();

-- Enrollment consistency: section matches grade level and campus, program on the
-- campus, dates inside the academic year (or term), section capacity respected.
CREATE FUNCTION sis.tg_student_enrollment_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_sec        record;
    v_prog_campus uuid;
    v_from       date;
    v_to         date;
    v_count      int;
BEGIN
    SELECT p.campus_id INTO v_prog_campus
      FROM academic.program p
     WHERE p.program_id = NEW.program_id;
    IF v_prog_campus IS NOT NULL AND v_prog_campus <> NEW.campus_id THEN
        RAISE EXCEPTION 'program % is not offered on campus %', NEW.program_id, NEW.campus_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.term_id IS NOT NULL THEN
        SELECT t.start_date, t.end_date INTO v_from, v_to
          FROM academic.term t WHERE t.term_id = NEW.term_id;
    ELSE
        SELECT y.start_date, y.end_date INTO v_from, v_to
          FROM academic.academic_year y WHERE y.academic_year_id = NEW.academic_year_id;
    END IF;
    IF NEW.enrolled_on > v_to OR NEW.enrolled_on < v_from - 30 THEN
        RAISE EXCEPTION 'enrolled_on % is outside the academic period % to %', NEW.enrolled_on, v_from, v_to
            USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.section_id IS NOT NULL THEN
        SELECT s.campus_id, s.grade_level_id, s.capacity INTO v_sec
          FROM academic.section s WHERE s.section_id = NEW.section_id;
        IF v_sec.grade_level_id <> NEW.grade_level_id OR v_sec.campus_id <> NEW.campus_id THEN
            RAISE EXCEPTION 'section % does not belong to grade level % on campus %', NEW.section_id, NEW.grade_level_id, NEW.campus_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.status = 'enrolled' AND v_sec.capacity IS NOT NULL THEN
            SELECT count(*) INTO v_count
              FROM sis.student_enrollment e
             WHERE e.section_id = NEW.section_id
               AND e.status = 'enrolled'
               AND e.student_enrollment_id <> NEW.student_enrollment_id;
            IF v_count >= v_sec.capacity THEN
                RAISE EXCEPTION 'section % is full (capacity %)', NEW.section_id, v_sec.capacity
                    USING ERRCODE = 'check_violation';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION sis.tg_student_enrollment_check () IS 'BEFORE INSERT/UPDATE on sis.student_enrollment: program offered on the campus, enrolled_on inside the academic year or term (30 days early allowed for pre-registration), section of the same grade level and campus, section capacity not exceeded.';

CREATE TRIGGER trg_student_enrollment_check
    BEFORE INSERT OR UPDATE OF program_id, grade_level_id, section_id, campus_id, status, enrolled_on, term_id
    ON sis.student_enrollment
    FOR EACH ROW EXECUTE FUNCTION sis.tg_student_enrollment_check();

-- Course registration: offering in the enrollment's year, term and campus;
-- default credits; credit cap per term; prerequisites completed.
CREATE FUNCTION sis.tg_course_registration_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_enr      record;
    v_off      record;
    v_max      numeric;
    v_load     numeric;
BEGIN
    SELECT e.academic_year_id, e.term_id, e.campus_id, e.program_id, e.status INTO v_enr
      FROM sis.student_enrollment e WHERE e.student_enrollment_id = NEW.student_enrollment_id;
    SELECT o.academic_year_id, o.term_id, o.campus_id, o.course_id, c.credits INTO v_off
      FROM academic.course_offering o
      JOIN academic.course c ON c.course_id = o.course_id
     WHERE o.course_offering_id = NEW.course_offering_id;

    -- New registrations need the open enrollment; completed or dropped rows may be
    -- back-filled against a closed enrollment (transcript import, prior semesters).
    IF TG_OP = 'INSERT' AND NEW.status = 'registered' AND v_enr.status <> 'enrolled' THEN
        RAISE EXCEPTION 'registrations need an active enrollment (enrollment % is %)', NEW.student_enrollment_id, v_enr.status
            USING ERRCODE = 'check_violation';
    END IF;
    IF v_off.academic_year_id <> v_enr.academic_year_id
       OR v_off.campus_id <> v_enr.campus_id
       OR (v_enr.term_id IS NOT NULL AND v_off.term_id IS NOT NULL AND v_off.term_id <> v_enr.term_id) THEN
        RAISE EXCEPTION 'offering % is not offered in the year, term and campus of enrollment %', NEW.course_offering_id, NEW.student_enrollment_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.credits_attempted IS NULL THEN
        NEW.credits_attempted := CASE WHEN NEW.is_audit THEN 0 ELSE v_off.credits END;
    END IF;

    IF NEW.status = 'registered' AND NEW.approved_by_user_id IS NULL THEN
        SELECT p.max_credits_per_term INTO v_max
          FROM academic.program p WHERE p.program_id = v_enr.program_id;
        IF v_max IS NOT NULL THEN
            SELECT coalesce(sum(r.credits_attempted), 0) INTO v_load
              FROM sis.course_registration r
             WHERE r.student_enrollment_id = NEW.student_enrollment_id
               AND r.status = 'registered'
               AND r.course_registration_id <> NEW.course_registration_id;
            IF v_load + coalesce(NEW.credits_attempted, 0) > v_max THEN
                RAISE EXCEPTION 'credit limit exceeded: % + % credits > % allowed per term', v_load, NEW.credits_attempted, v_max
                    USING ERRCODE = 'check_violation';
            END IF;
        END IF;
        IF EXISTS (SELECT 1
                     FROM academic.course_prerequisite cp
                    WHERE cp.course_id = v_off.course_id
                      AND NOT EXISTS (SELECT 1
                                        FROM sis.course_registration r
                                        JOIN academic.course_offering o2 ON o2.course_offering_id = r.course_offering_id
                                       WHERE r.student_id = NEW.student_id
                                         AND r.status = 'completed'
                                         AND o2.course_id = cp.prerequisite_course_id)) THEN
            RAISE EXCEPTION 'prerequisites of course % are not completed', v_off.course_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION sis.tg_course_registration_check () IS 'BEFORE INSERT/UPDATE on sis.course_registration: active enrollment for new registered rows (completed history may attach to a closed enrollment), offering in the same year, term and campus, credits default to course credits, term load <= program.max_credits_per_term and prerequisites completed (both waived when approved_by_user_id is set).';

CREATE TRIGGER trg_course_registration_check
    BEFORE INSERT OR UPDATE OF status, course_offering_id, student_enrollment_id, credits_attempted, approved_by_user_id
    ON sis.course_registration
    FOR EACH ROW EXECUTE FUNCTION sis.tg_course_registration_check();

-- Approved outgoing transfer: student becomes transferred, active enrollment closes.
CREATE FUNCTION sis.tg_student_transfer_apply() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.direction <> 'outgoing' OR NEW.status <> 'approved'
       OR (TG_OP = 'UPDATE' AND OLD.status = 'approved') THEN
        RETURN NULL;
    END IF;
    UPDATE sis.student_enrollment e
       SET status = 'transferred',
           exited_on = greatest(NEW.transfer_date, e.enrolled_on + 1),
           exit_reason = coalesce(e.exit_reason, 'Transferred to ' || NEW.other_school_name)
     WHERE e.student_id = NEW.student_id
       AND e.status = 'enrolled';
    UPDATE sis.student s
       SET status = 'transferred',
           left_on = NEW.transfer_date,
           leaving_reason = coalesce(NEW.reason, 'Transferred to ' || NEW.other_school_name)
     WHERE s.student_id = NEW.student_id
       AND s.status <> 'transferred';
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION sis.tg_student_transfer_apply () IS 'AFTER INSERT/UPDATE OF status on sis.student_transfer: approving an outgoing transfer closes the active enrollment (status transferred) and sets the student to transferred with left_on = transfer_date.';

CREATE TRIGGER trg_student_transfer_apply
    AFTER INSERT OR UPDATE OF status ON sis.student_transfer
    FOR EACH ROW EXECUTE FUNCTION sis.tg_student_transfer_apply();

-- =============================================================================
-- 18 · timetable — bell schedules, periods, weekly timetable entries, substitutions
-- Module doc: docs/modules/18-timetable.md
-- Depends on: core (campus, room), hr (staff, leave_request), academic
--             (section, course_offering, academic_year), iam (app_user).
-- Shared ENUM used: core.approval_status. Shared domain: core.day_of_week (ISO 1 = Monday).
--
-- Clash rules (all on the weekly pattern, per day_of_week and period, over the
-- overlapping effective date ranges):
--   ex_timetable_entry_staff_clash    a teacher teaches one class per period
--   ex_timetable_entry_room_clash     a room hosts one class per period
--   ex_timetable_entry_section_clash  a section has one class per period
--   trg_timetable_entry_check         cross-schedule time overlaps, campus checks
--   trg_substitution_check            substitute teacher and room are free that day
-- Clash violations raise SQLSTATE 23P01 (exclusion_violation), which the API maps to 409.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- bell_schedule — named set of periods of a campus (regular day, half day …)
-- -----------------------------------------------------------------------------
CREATE TABLE timetable.bell_schedule (
    bell_schedule_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    code core.code NOT NULL,
    name text NOT NULL,
    description text,
    applies_from date,
    applies_to date,
    validity daterange GENERATED ALWAYS AS (
        daterange (
            applies_from,
            applies_to,
            '[]'
        )
    ) STORED,
    is_default boolean NOT NULL DEFAULT false,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_bell_schedule_campus_code UNIQUE (campus_id, code),
    CONSTRAINT ck_bell_schedule_dates CHECK (applies_to >= applies_from),
    CONSTRAINT ck_bell_schedule_default_active CHECK (
        NOT is_default
        OR is_active
    )
);

COMMENT ON TABLE timetable.bell_schedule IS 'Named daily bell schedule of a campus (Regular, Half Day, Lecture Slots): the ordered set of teaching periods and breaks. One active default schedule per campus drives the weekly timetable; others are used on special days.';

COMMENT ON COLUMN timetable.bell_schedule.code IS 'Short code, unique per campus (N-REG, N-HALF, C-LECT).';

COMMENT ON COLUMN timetable.bell_schedule.applies_from IS 'First date the schedule may be used (NULL = no lower limit).';

COMMENT ON COLUMN timetable.bell_schedule.applies_to IS 'Last date the schedule may be used (NULL = open-ended).';

COMMENT ON COLUMN timetable.bell_schedule.validity IS 'Generated: daterange(applies_from, applies_to, ''[]''), unbounded where a limit is NULL.';

COMMENT ON COLUMN timetable.bell_schedule.is_default IS 'The campus''s regular schedule used by the weekly timetable; at most one active default per campus (uix_bell_schedule_default).';

COMMENT ON COLUMN timetable.bell_schedule.is_active IS 'False when the schedule is retired; retired schedules keep their periods for history.';

CREATE UNIQUE INDEX uix_bell_schedule_default ON timetable.bell_schedule (campus_id)
WHERE
    is_default
    AND is_active;

-- -----------------------------------------------------------------------------
-- period — one teaching period or break within a bell schedule
-- -----------------------------------------------------------------------------
CREATE TABLE timetable.period (
    period_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    bell_schedule_id uuid NOT NULL REFERENCES timetable.bell_schedule (bell_schedule_id) ON DELETE CASCADE,
    code core.code NOT NULL,
    name text NOT NULL,
    sequence_no smallint NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    is_break boolean NOT NULL DEFAULT false,
    duration_minutes integer GENERATED ALWAYS AS (
        (
            (
                extract(
                    epoch
                    FROM end_time
                ) - extract(
                    epoch
                    FROM start_time
                )
            ) / 60
        )::integer
    ) STORED,
    time_span int4range GENERATED ALWAYS AS (
        int4range (
            (
                extract(
                    epoch
                    FROM start_time
                ) / 60
            )::integer,
            (
                extract(
                    epoch
                    FROM end_time
                ) / 60
            )::integer,
            '[)'
        )
    ) STORED,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_period_schedule_code UNIQUE (bell_schedule_id, code),
    CONSTRAINT uq_period_schedule_sequence UNIQUE (bell_schedule_id, sequence_no),
    CONSTRAINT ck_period_times CHECK (end_time > start_time),
    CONSTRAINT ck_period_sequence_no CHECK (sequence_no BETWEEN 1 AND 30),
    CONSTRAINT ex_period_overlap EXCLUDE USING gist (
        bell_schedule_id
        WITH
            =,
            time_span
        WITH
            &&
    )
);

COMMENT ON TABLE timetable.period IS 'A period (P1 … P8, lecture slot) or break (recess, lunch) of a bell schedule with its start and end time. Periods of one schedule never overlap (ex_period_overlap).';

COMMENT ON COLUMN timetable.period.code IS 'Short code shown on timetable grids (P1, P2, REC, LUN, S1 …), unique within the schedule.';

COMMENT ON COLUMN timetable.period.sequence_no IS 'Order of the period within the day (1 = first).';

COMMENT ON COLUMN timetable.period.start_time IS 'Local start time on the campus clock (campus timezone).';

COMMENT ON COLUMN timetable.period.is_break IS 'True for recess, lunch and other non-teaching slots; timetable entries cannot use break periods.';

COMMENT ON COLUMN timetable.period.duration_minutes IS 'Generated: end_time minus start_time in minutes.';

COMMENT ON COLUMN timetable.period.time_span IS 'Generated: [start, end) in minutes after midnight, used by ex_period_overlap and the cross-schedule clash checks.';

-- -----------------------------------------------------------------------------
-- timetable_entry — recurring weekly slot: offering, teacher, room, period, day
-- -----------------------------------------------------------------------------
CREATE TABLE timetable.timetable_entry (
    timetable_entry_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id),
    section_id uuid REFERENCES academic.section (section_id),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    room_id uuid REFERENCES core.room (room_id),
    period_id uuid NOT NULL REFERENCES timetable.period (period_id),
    day_of_week core.day_of_week NOT NULL,
    entry_type varchar(20) NOT NULL DEFAULT 'lecture',
    effective_from date NOT NULL,
    effective_to date,
    effective daterange GENERATED ALWAYS AS (
        daterange (
            effective_from,
            effective_to,
            '[]'
        )
    ) STORED,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_timetable_entry_dates CHECK (
        effective_to >= effective_from
    ),
    CONSTRAINT ck_timetable_entry_type CHECK (
        entry_type IN (
            'lecture',
            'lab',
            'tutorial',
            'activity',
            'study_hall',
            'assembly'
        )
    ),
    CONSTRAINT ex_timetable_entry_staff_clash EXCLUDE USING gist (
        staff_id
        WITH
            =,
            day_of_week
        WITH
            =,
            period_id
        WITH
            =,
            effective
        WITH
            &&
    ),
    CONSTRAINT ex_timetable_entry_room_clash EXCLUDE USING gist (
        room_id
        WITH
            =,
            day_of_week
        WITH
            =,
            period_id
        WITH
            =,
            effective
        WITH
            &&
    )
    WHERE (room_id IS NOT NULL),
        CONSTRAINT ex_timetable_entry_section_clash EXCLUDE USING gist (
            section_id
            WITH
                =,
                day_of_week
            WITH
                =,
                period_id
            WITH
                =,
                effective
            WITH
                &&
        )
    WHERE (section_id IS NOT NULL)
);

COMMENT ON TABLE timetable.timetable_entry IS 'Recurring weekly class: a course offering taught by a teacher in a room during a period on a day of the week, between effective_from and effective_to. Teacher, room and section clashes are excluded by gist constraints; cross-schedule overlaps by trg_timetable_entry_check.';

COMMENT ON COLUMN timetable.timetable_entry.section_id IS 'Section taught; copied from academic.course_offering.section_id when the offering belongs to a section (trg_timetable_entry_check). NULL for cross-section electives.';

COMMENT ON COLUMN timetable.timetable_entry.staff_id IS 'Teacher who normally takes the class; day-level changes are recorded as substitutions.';

COMMENT ON COLUMN timetable.timetable_entry.room_id IS 'Room of the class (NULL = online or outdoor); must be on the campus of the offering.';

COMMENT ON COLUMN timetable.timetable_entry.period_id IS 'Teaching period (not a break) of a bell schedule of the offering''s campus.';

COMMENT ON COLUMN timetable.timetable_entry.day_of_week IS 'ISO day of week, 1 = Monday … 7 = Sunday.';

COMMENT ON COLUMN timetable.timetable_entry.entry_type IS 'lecture, lab, tutorial, activity, study_hall or assembly.';

COMMENT ON COLUMN timetable.timetable_entry.effective_from IS 'First date the weekly slot applies (normally the first teaching day of the term).';

COMMENT ON COLUMN timetable.timetable_entry.effective_to IS 'Last date the weekly slot applies (defaults to the end of the academic year). Changing a timetable mid-term closes the old entry and starts a new one.';

COMMENT ON COLUMN timetable.timetable_entry.effective IS 'Generated: daterange(effective_from, effective_to, ''[]''), used by the clash exclusions.';

CREATE INDEX ix_timetable_entry_course_offering_id ON timetable.timetable_entry (course_offering_id);

CREATE INDEX ix_timetable_entry_section_id_day ON timetable.timetable_entry (section_id, day_of_week);

CREATE INDEX ix_timetable_entry_staff_id_day ON timetable.timetable_entry (staff_id, day_of_week);

CREATE INDEX ix_timetable_entry_room_id_day ON timetable.timetable_entry (room_id, day_of_week);

CREATE INDEX ix_timetable_entry_period_id ON timetable.timetable_entry (period_id);

-- -----------------------------------------------------------------------------
-- substitution — one-day cover or cancellation of a timetable entry
-- -----------------------------------------------------------------------------
CREATE TABLE timetable.substitution (
    substitution_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    timetable_entry_id uuid NOT NULL REFERENCES timetable.timetable_entry (timetable_entry_id),
    substitution_date date NOT NULL,
    substitute_staff_id uuid REFERENCES hr.staff (staff_id),
    substitute_room_id uuid REFERENCES core.room (room_id),
    is_class_cancelled boolean NOT NULL DEFAULT false,
    reason text NOT NULL,
    leave_request_id uuid REFERENCES hr.leave_request (leave_request_id),
    status core.approval_status NOT NULL DEFAULT 'pending',
    requested_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_at timestamptz,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_substitution_kind CHECK (
        (
            is_class_cancelled
            AND substitute_staff_id IS NULL
            AND substitute_room_id IS NULL
        )
        OR (
            NOT is_class_cancelled
            AND num_nonnulls (
                substitute_staff_id,
                substitute_room_id
            ) >= 1
        )
    ),
    CONSTRAINT ck_substitution_approved CHECK (
        (status = 'approved') = (
            approved_by_user_id IS NOT NULL
            AND approved_at IS NOT NULL
        )
        OR status = 'rejected'
    )
);

COMMENT ON TABLE timetable.substitution IS 'Day-level change to a timetable entry: a substitute teacher, a room change, or a cancelled class, usually caused by teacher leave. At most one live (pending or approved) substitution per entry and date; the substitute teacher and room must be free in that period (trg_substitution_check, SQLSTATE 23P01 → 409).';

COMMENT ON COLUMN timetable.substitution.substitution_date IS 'The date affected; its ISO weekday must equal the entry''s day_of_week and lie inside the entry''s effective range.';

COMMENT ON COLUMN timetable.substitution.substitute_staff_id IS 'Teacher covering the class (NULL when only the room changes or the class is cancelled). Cannot be the entry''s own teacher.';

COMMENT ON COLUMN timetable.substitution.substitute_room_id IS 'Replacement room for the day (NULL = the entry''s usual room).';

COMMENT ON COLUMN timetable.substitution.is_class_cancelled IS 'True when the class does not take place; then no substitute teacher or room is given and attendance is not taken.';

COMMENT ON COLUMN timetable.substitution.leave_request_id IS 'Approved staff leave that caused the substitution (hr.leave_request), if any.';

COMMENT ON COLUMN timetable.substitution.status IS 'pending (proposed by the timetable coordinator), approved (published to teachers and students), rejected or cancelled.';

COMMENT ON COLUMN timetable.substitution.requested_by_user_id IS 'Coordinator or HOD who proposed the substitution.';

COMMENT ON COLUMN timetable.substitution.approved_by_user_id IS 'Principal or campus admin who approved it; required with approved_at when status = approved.';

CREATE UNIQUE INDEX uix_substitution_entry_date_live ON timetable.substitution (
    timetable_entry_id,
    substitution_date
)
WHERE
    status IN ('pending', 'approved');

CREATE INDEX ix_substitution_substitution_date ON timetable.substitution (substitution_date);

CREATE INDEX ix_substitution_substitute_staff_id_date ON timetable.substitution (
    substitute_staff_id,
    substitution_date
);

CREATE INDEX ix_substitution_substitute_room_id ON timetable.substitution (substitute_room_id)
WHERE
    substitute_room_id IS NOT NULL;

CREATE INDEX ix_substitution_leave_request_id ON timetable.substitution (leave_request_id)
WHERE
    leave_request_id IS NOT NULL;

CREATE INDEX ix_substitution_requested_by_user_id ON timetable.substitution (requested_by_user_id)
WHERE
    requested_by_user_id IS NOT NULL;

CREATE INDEX ix_substitution_approved_by_user_id ON timetable.substitution (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Views
-- -----------------------------------------------------------------------------
CREATE VIEW timetable.v_timetable AS
SELECT
    te.timetable_entry_id,
    te.day_of_week,
    per.period_id,
    per.code AS period_code,
    per.sequence_no,
    per.start_time,
    per.end_time,
    sch.bell_schedule_id,
    sch.campus_id,
    te.course_offering_id,
    crs.code AS course_code,
    crs.name AS course_name,
    te.section_id,
    sec.code AS section_code,
    te.staff_id,
    psn.full_name AS staff_name,
    te.room_id,
    rm.code AS room_code,
    te.entry_type,
    te.effective_from,
    te.effective_to
FROM
    timetable.timetable_entry te
    JOIN timetable.period per ON per.period_id = te.period_id
    JOIN timetable.bell_schedule sch ON sch.bell_schedule_id = per.bell_schedule_id
    JOIN academic.course_offering ofr ON ofr.course_offering_id = te.course_offering_id
    JOIN academic.course crs ON crs.course_id = ofr.course_id
    JOIN hr.staff stf ON stf.staff_id = te.staff_id
    JOIN people.person psn ON psn.person_id = stf.person_id
    LEFT JOIN academic.section sec ON sec.section_id = te.section_id
    LEFT JOIN core.room rm ON rm.room_id = te.room_id;

COMMENT ON VIEW timetable.v_timetable IS 'Resolved weekly timetable: every entry with its period times, course, section, teacher name and room. Filter by section_id, staff_id or room_id and a date inside effective_from..effective_to; overlay timetable.substitution for a specific date.';

CREATE VIEW timetable.v_room_utilisation AS
SELECT
    rm.room_id,
    rm.campus_id,
    rm.code AS room_code,
    rm.name AS room_name,
    sch.bell_schedule_id,
    count(te.timetable_entry_id) AS booked_slots,
    5 * (
        SELECT count(*)
        FROM timetable.period tp
        WHERE
            tp.bell_schedule_id = sch.bell_schedule_id
            AND NOT tp.is_break
    ) AS available_slots,
    round(
        100.0 * count(te.timetable_entry_id) / nullif(
            5 * (
                SELECT count(*)
                FROM timetable.period tq
                WHERE
                    tq.bell_schedule_id = sch.bell_schedule_id
                    AND NOT tq.is_break
            ),
            0
        ),
        1
    ) AS utilisation_pct
FROM
    core.room rm
    JOIN timetable.bell_schedule sch ON sch.campus_id = rm.campus_id
    AND sch.is_default
    AND sch.is_active
    LEFT JOIN timetable.period per ON per.bell_schedule_id = sch.bell_schedule_id
    LEFT JOIN timetable.timetable_entry te ON te.room_id = rm.room_id
    AND te.period_id = per.period_id
    AND current_date <@ te.effective
WHERE
    rm.deleted_at IS NULL
GROUP BY
    rm.room_id,
    rm.campus_id,
    rm.code,
    rm.name,
    sch.bell_schedule_id;

COMMENT ON VIEW timetable.v_room_utilisation IS 'Weekly utilisation of each room against the campus default bell schedule, for entries effective today: booked teaching slots, available slots (teaching periods x 5 weekdays) and percentage.';

-- -----------------------------------------------------------------------------
-- Business rules
-- -----------------------------------------------------------------------------

-- Entry checks: teaching period on the offering's campus, room on the campus,
-- section copied and matched, dates inside the academic year, and no teacher,
-- room or section overlap with periods of OTHER bell schedules.
CREATE FUNCTION timetable.tg_timetable_entry_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_off          record;
    v_per          record;
    v_room_campus  uuid;
    v_year         record;
BEGIN
    SELECT ofr.campus_id, ofr.section_id, ofr.academic_year_id INTO v_off
      FROM academic.course_offering ofr WHERE ofr.course_offering_id = NEW.course_offering_id;
    SELECT per.is_break, per.time_span, sch.campus_id INTO v_per
      FROM timetable.period per
      JOIN timetable.bell_schedule sch ON sch.bell_schedule_id = per.bell_schedule_id
     WHERE per.period_id = NEW.period_id;

    IF v_per.is_break THEN
        RAISE EXCEPTION 'period % is a break', NEW.period_id USING ERRCODE = 'check_violation';
    END IF;
    IF v_per.campus_id <> v_off.campus_id THEN
        RAISE EXCEPTION 'period % belongs to another campus than offering %', NEW.period_id, NEW.course_offering_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.room_id IS NOT NULL THEN
        SELECT rm.campus_id INTO v_room_campus FROM core.room rm WHERE rm.room_id = NEW.room_id;
        IF v_room_campus <> v_off.campus_id THEN
            RAISE EXCEPTION 'room % is not on the campus of offering %', NEW.room_id, NEW.course_offering_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    IF v_off.section_id IS NOT NULL THEN
        IF NEW.section_id IS NULL THEN
            NEW.section_id := v_off.section_id;
        ELSIF NEW.section_id <> v_off.section_id THEN
            RAISE EXCEPTION 'offering % belongs to section %, not %', NEW.course_offering_id, v_off.section_id, NEW.section_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    SELECT yr.start_date, yr.end_date INTO v_year
      FROM academic.academic_year yr WHERE yr.academic_year_id = v_off.academic_year_id;
    IF NEW.effective_from < v_year.start_date OR coalesce(NEW.effective_to, v_year.end_date) > v_year.end_date THEN
        RAISE EXCEPTION 'effective dates must lie inside the academic year % to %', v_year.start_date, v_year.end_date
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.effective_to IS NULL THEN
        NEW.effective_to := v_year.end_date;
    END IF;

    IF EXISTS (SELECT 1
                 FROM timetable.timetable_entry te
                 JOIN timetable.period per ON per.period_id = te.period_id
                WHERE te.timetable_entry_id <> NEW.timetable_entry_id
                  AND te.day_of_week = NEW.day_of_week
                  AND te.period_id <> NEW.period_id
                  AND per.time_span && v_per.time_span
                  AND te.effective && daterange(NEW.effective_from, NEW.effective_to, '[]')
                  AND (te.staff_id = NEW.staff_id
                       OR te.room_id = NEW.room_id
                       OR te.section_id = NEW.section_id)) THEN
        RAISE EXCEPTION 'teacher, room or section is already booked at an overlapping time on day %', NEW.day_of_week
            USING ERRCODE = 'exclusion_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION timetable.tg_timetable_entry_check () IS 'BEFORE INSERT/UPDATE on timetable_entry: teaching period of the offering''s campus, room on the same campus, section copied from or matched to the offering, effective range inside the academic year (effective_to defaults to the year end), and no teacher, room or section overlap with periods of other bell schedules (23P01).';

CREATE TRIGGER trg_timetable_entry_check
    BEFORE INSERT OR UPDATE OF course_offering_id, section_id, staff_id, room_id, period_id, day_of_week, effective_from, effective_to
    ON timetable.timetable_entry
    FOR EACH ROW EXECUTE FUNCTION timetable.tg_timetable_entry_check();

-- Substitution checks: weekday and range match the entry; substitute teacher is
-- not the entry teacher and is free (no own class without cover, no other cover);
-- substitute room is free.
CREATE FUNCTION timetable.tg_substitution_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_entry  record;
BEGIN
    IF NEW.status IN ('rejected', 'cancelled') THEN
        RETURN NEW;
    END IF;
    SELECT te.staff_id, te.day_of_week, te.effective, per.time_span INTO v_entry
      FROM timetable.timetable_entry te
      JOIN timetable.period per ON per.period_id = te.period_id
     WHERE te.timetable_entry_id = NEW.timetable_entry_id;

    IF extract(isodow FROM NEW.substitution_date)::int <> v_entry.day_of_week
       OR NOT (NEW.substitution_date <@ v_entry.effective) THEN
        RAISE EXCEPTION 'entry % does not take place on %', NEW.timetable_entry_id, NEW.substitution_date
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.substitute_staff_id = v_entry.staff_id THEN
        RAISE EXCEPTION 'the substitute must be a different teacher' USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.substitute_staff_id IS NOT NULL AND (
         -- the substitute teaches an own class at an overlapping time that day,
         -- unless that class is itself covered or cancelled that day
         EXISTS (SELECT 1
                   FROM timetable.timetable_entry te
                   JOIN timetable.period per ON per.period_id = te.period_id
                  WHERE te.staff_id = NEW.substitute_staff_id
                    AND te.day_of_week = v_entry.day_of_week
                    AND NEW.substitution_date <@ te.effective
                    AND per.time_span && v_entry.time_span
                    AND NOT EXISTS (SELECT 1
                                      FROM timetable.substitution sub2
                                     WHERE sub2.timetable_entry_id = te.timetable_entry_id
                                       AND sub2.substitution_date = NEW.substitution_date
                                       AND sub2.status IN ('pending', 'approved')))
         -- or already covers another class at an overlapping time
      OR EXISTS (SELECT 1
                   FROM timetable.substitution sub
                   JOIN timetable.timetable_entry te ON te.timetable_entry_id = sub.timetable_entry_id
                   JOIN timetable.period per ON per.period_id = te.period_id
                  WHERE sub.substitution_id <> NEW.substitution_id
                    AND sub.substitute_staff_id = NEW.substitute_staff_id
                    AND sub.substitution_date = NEW.substitution_date
                    AND sub.status IN ('pending', 'approved')
                    AND per.time_span && v_entry.time_span)) THEN
        RAISE EXCEPTION 'substitute teacher % is not free on % at that time', NEW.substitute_staff_id, NEW.substitution_date
            USING ERRCODE = 'exclusion_violation';
    END IF;

    IF NEW.substitute_room_id IS NOT NULL AND EXISTS (
         SELECT 1
           FROM timetable.timetable_entry te
           JOIN timetable.period per ON per.period_id = te.period_id
          WHERE te.room_id = NEW.substitute_room_id
            AND te.timetable_entry_id <> NEW.timetable_entry_id
            AND te.day_of_week = v_entry.day_of_week
            AND NEW.substitution_date <@ te.effective
            AND per.time_span && v_entry.time_span) THEN
        RAISE EXCEPTION 'room % is booked on % at that time', NEW.substitute_room_id, NEW.substitution_date
            USING ERRCODE = 'exclusion_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION timetable.tg_substitution_check () IS 'BEFORE INSERT/UPDATE on substitution (pending or approved rows): date matches the entry''s weekday and effective range, substitute differs from the entry teacher and is free (own classes not covered, other covers), substitute room is free. Clashes raise 23P01, mapped to HTTP 409.';

CREATE TRIGGER trg_substitution_check
    BEFORE INSERT OR UPDATE OF timetable_entry_id, substitution_date, substitute_staff_id, substitute_room_id, status
    ON timetable.substitution
    FOR EACH ROW EXECUTE FUNCTION timetable.tg_substitution_check();

-- =============================================================================
-- 19 · attendance — student registers, student leave, staff attendance
-- Module doc: docs/modules/19-attendance.md
-- Depends on: core (campus, setting), people (person), iam (app_user),
--             docs (file), hr (staff, leave_request),
--             academic (section, course_offering),
--             sis (student, student_enrollment, course_registration),
--             timetable (period, timetable_entry).
-- A register (student_attendance_session) is taken either for a whole section
-- (K-12 homeroom, daily or per period) or for a course offering (higher-ed
-- lecture). Attendance rows are never deleted: corrections are updates with a
-- reason and are captured by the audit trigger (95_triggers.sql).
-- Attendance % = sum of attendance_type.present_weight over the marks whose type
-- counts toward the total, divided by the number of such marks
-- (fn_student_attendance_pct). The low-attendance alert rule is
-- fn_low_attendance_students; its threshold comes from core.setting
-- attendance/low_attendance_threshold_pct (default 75).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs
-- -----------------------------------------------------------------------------
CREATE TYPE attendance.session_status AS ENUM ('open', 'submitted', 'locked');

COMMENT ON TYPE attendance.session_status IS 'Register workflow: open (being marked), submitted (finalised by the teacher; later edits need a correction reason), locked (closed by the office or the nightly job; no edits).';

CREATE TYPE attendance.capture_method AS ENUM ('manual', 'biometric', 'rfid', 'mobile_app', 'import');

COMMENT ON TYPE attendance.capture_method IS 'How a staff attendance row was captured: manual entry, biometric terminal, RFID card, mobile app geo check-in or bulk import.';

-- -----------------------------------------------------------------------------
-- attendance_type (L) — P, A, L, E, H, OD with the weight used for attendance %
-- -----------------------------------------------------------------------------
CREATE TABLE attendance.attendance_type (
    attendance_type_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    present_weight numeric(3, 2) NOT NULL DEFAULT 1,
    counts_toward_total boolean NOT NULL DEFAULT true,
    is_excused boolean NOT NULL DEFAULT false,
    applies_to_students boolean NOT NULL DEFAULT true,
    applies_to_staff boolean NOT NULL DEFAULT true,
    color_hex char(7),
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_attendance_type_code CHECK (
        attendance_type_code ~ '^[A-Z]{1,4}$'
    ),
    CONSTRAINT ck_attendance_type_present_weight CHECK (
        present_weight BETWEEN 0 AND 1
    ),
    CONSTRAINT ck_attendance_type_applies CHECK (
        applies_to_students
        OR applies_to_staff
    ),
    CONSTRAINT ck_attendance_type_color_hex CHECK (
        color_hex ~ '^#[0-9A-Fa-f]{6}$'
    )
);

COMMENT ON TABLE attendance.attendance_type IS 'Lookup: attendance marks (P present, A absent, L late, E excused, H half-day, OD on duty) with the weight each one contributes to attendance %.';

COMMENT ON COLUMN attendance.attendance_type.present_weight IS 'Fraction of a present day this mark is worth in attendance %: P = 1, L = 1, OD = 1, H = 0.5, A = 0.';

COMMENT ON COLUMN attendance.attendance_type.counts_toward_total IS 'False for marks left out of the denominator of attendance % (E excused leave).';

COMMENT ON COLUMN attendance.attendance_type.is_excused IS 'True when the absence is authorised (approved leave); excused absences never raise a low-attendance alert on their own.';

COMMENT ON COLUMN attendance.attendance_type.applies_to_students IS 'Mark may be used in student registers (student_attendance).';

COMMENT ON COLUMN attendance.attendance_type.applies_to_staff IS 'Mark may be used for staff attendance (staff_attendance).';

COMMENT ON COLUMN attendance.attendance_type.color_hex IS 'Colour of the mark in register grids and the monthly calendar.';

-- -----------------------------------------------------------------------------
-- student_attendance_session — one register taken for a section or an offering
-- -----------------------------------------------------------------------------
CREATE TABLE attendance.student_attendance_session (
    student_attendance_session_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    section_id uuid REFERENCES academic.section (section_id),
    course_offering_id uuid REFERENCES academic.course_offering (course_offering_id),
    session_date date NOT NULL,
    period_id uuid REFERENCES timetable.period (period_id),
    timetable_entry_id uuid REFERENCES timetable.timetable_entry (timetable_entry_id),
    taken_by_staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    status attendance.session_status NOT NULL DEFAULT 'open',
    opened_at timestamptz NOT NULL DEFAULT now(),
    submitted_at timestamptz,
    locked_at timestamptz,
    locked_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    marked_count smallint NOT NULL DEFAULT 0,
    present_count smallint NOT NULL DEFAULT 0,
    absent_count smallint NOT NULL DEFAULT 0,
    late_count smallint NOT NULL DEFAULT 0,
    excused_count smallint NOT NULL DEFAULT 0,
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_student_attendance_session_target CHECK (
        num_nonnulls (
            section_id,
            course_offering_id
        ) = 1
    ),
    CONSTRAINT ck_student_attendance_session_submitted CHECK (
        status = 'open'
        OR submitted_at IS NOT NULL
    ),
    CONSTRAINT ck_student_attendance_session_locked CHECK (
        (status = 'locked') = (locked_at IS NOT NULL)
    ),
    CONSTRAINT ck_student_attendance_session_counts CHECK (
        marked_count >= 0
        AND present_count + absent_count + late_count + excused_count <= marked_count
    ),
    CONSTRAINT uq_student_attendance_session_slot UNIQUE NULLS NOT DISTINCT (
        section_id,
        course_offering_id,
        session_date,
        period_id
    )
);

COMMENT ON TABLE attendance.student_attendance_session IS 'A register: one roll call for a section (K-12 homeroom, daily when period_id is NULL) or a course offering (lecture) on a date and optional period. One register per target, date and period (uq_student_attendance_session_slot).';

COMMENT ON COLUMN attendance.student_attendance_session.section_id IS 'Section whose enrolled students are on the register; exactly one of section_id and course_offering_id is set (ck_student_attendance_session_target).';

COMMENT ON COLUMN attendance.student_attendance_session.course_offering_id IS 'Course offering whose registered students are on the register (higher-ed lectures, electives).';

COMMENT ON COLUMN attendance.student_attendance_session.period_id IS 'Bell period of a period-wise register; NULL = daily register taken once per day.';

COMMENT ON COLUMN attendance.student_attendance_session.timetable_entry_id IS 'Timetable slot the register belongs to, when it was opened from the teacher''s timetable.';

COMMENT ON COLUMN attendance.student_attendance_session.taken_by_staff_id IS 'Teacher who took the register (class teacher, subject teacher or substitute).';

COMMENT ON COLUMN attendance.student_attendance_session.status IS 'attendance.session_status: open, submitted, locked. Marks of a locked register cannot change (trg_student_attendance_guard); the office may unlock back to submitted.';

COMMENT ON COLUMN attendance.student_attendance_session.locked_by_user_id IS 'Office user who locked the register; NULL when locked by the nightly job.';

COMMENT ON COLUMN attendance.student_attendance_session.marked_count IS 'Maintained by trg_student_attendance_rollup: number of students marked on this register.';

COMMENT ON COLUMN attendance.student_attendance_session.present_count IS 'Maintained by trg_student_attendance_rollup: marks with present_weight > 0 other than L (P, H, OD).';

COMMENT ON COLUMN attendance.student_attendance_session.absent_count IS 'Maintained by trg_student_attendance_rollup: marks with present_weight 0 that are not excused (A).';

COMMENT ON COLUMN attendance.student_attendance_session.late_count IS 'Maintained by trg_student_attendance_rollup: marks L.';

COMMENT ON COLUMN attendance.student_attendance_session.excused_count IS 'Maintained by trg_student_attendance_rollup: marks whose type is excused (E).';

CREATE INDEX ix_student_attendance_session_campus_id_date ON attendance.student_attendance_session (campus_id, session_date);

CREATE INDEX ix_student_attendance_session_course_offering_id ON attendance.student_attendance_session (course_offering_id)
WHERE
    course_offering_id IS NOT NULL;

CREATE INDEX ix_student_attendance_session_period_id ON attendance.student_attendance_session (period_id)
WHERE
    period_id IS NOT NULL;

CREATE INDEX ix_student_attendance_session_timetable_entry_id ON attendance.student_attendance_session (timetable_entry_id)
WHERE
    timetable_entry_id IS NOT NULL;

CREATE INDEX ix_student_attendance_session_taken_by_staff_id ON attendance.student_attendance_session (
    taken_by_staff_id,
    session_date
);

CREATE INDEX ix_student_attendance_session_locked_by_user_id ON attendance.student_attendance_session (locked_by_user_id)
WHERE
    locked_by_user_id IS NOT NULL;

CREATE INDEX ix_student_attendance_session_open ON attendance.student_attendance_session (session_date)
WHERE
    status = 'open';

-- -----------------------------------------------------------------------------
-- student_leave_request — leave applied by a guardian (or an adult student)
-- -----------------------------------------------------------------------------
CREATE TABLE attendance.student_leave_request (
    student_leave_request_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    requested_by_person_id uuid NOT NULL REFERENCES people.person (person_id),
    from_date date NOT NULL,
    to_date date NOT NULL,
    leave_period daterange GENERATED ALWAYS AS (
        daterange (from_date, to_date, '[]')
    ) STORED,
    is_half_day boolean NOT NULL DEFAULT false,
    reason text NOT NULL,
    is_medical boolean NOT NULL DEFAULT false,
    file_id uuid REFERENCES docs.file (file_id),
    status core.approval_status NOT NULL DEFAULT 'pending',
    submitted_at timestamptz NOT NULL DEFAULT now(),
    reviewed_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    reviewed_at timestamptz,
    review_note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_student_leave_request_dates CHECK (to_date >= from_date),
    CONSTRAINT ck_student_leave_request_length CHECK (to_date - from_date <= 60),
    CONSTRAINT ck_student_leave_request_half_day CHECK (
        NOT is_half_day
        OR from_date = to_date
    ),
    CONSTRAINT ck_student_leave_request_review CHECK (
        (
            status IN ('approved', 'rejected')
        ) = (
            reviewed_by_user_id IS NOT NULL
            AND reviewed_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_student_leave_request_rejected CHECK (
        status <> 'rejected'
        OR review_note IS NOT NULL
    ),
    CONSTRAINT ex_student_leave_request_overlap EXCLUDE USING gist (
        student_id
        WITH
            =,
            leave_period
        WITH
            &&
    )
    WHERE (
            status IN ('pending', 'approved')
        )
);

COMMENT ON TABLE attendance.student_leave_request IS 'Leave of absence for a student, applied by a guardian or an adult student and decided by the class teacher or office. Pending and approved requests of a student never overlap (ex_student_leave_request_overlap). Approving full-day leave turns A marks in its range into E (trg_student_leave_request_apply).';

COMMENT ON COLUMN attendance.student_leave_request.requested_by_person_id IS 'Guardian (or the student) who applied; must be the student or one of the student''s guardians (enforced by the API).';

COMMENT ON COLUMN attendance.student_leave_request.leave_period IS 'Generated: inclusive daterange [from_date, to_date] used by the overlap exclusion constraint.';

COMMENT ON COLUMN attendance.student_leave_request.is_half_day IS 'Half-day leave; only for single-day requests (ck_student_leave_request_half_day). Half-day leave is marked H, not E.';

COMMENT ON COLUMN attendance.student_leave_request.is_medical IS 'Sick leave; a medical certificate (file_id) is expected for more than two days.';

COMMENT ON COLUMN attendance.student_leave_request.file_id IS 'Supporting document such as a medical certificate (docs.file).';

COMMENT ON COLUMN attendance.student_leave_request.status IS 'Shared ENUM core.approval_status: pending, then approved or rejected; cancelled by the requester before the leave starts.';

COMMENT ON COLUMN attendance.student_leave_request.reviewed_by_user_id IS 'Class teacher or office user who decided; set together with reviewed_at exactly when approved or rejected.';

COMMENT ON COLUMN attendance.student_leave_request.review_note IS 'Reviewer note; mandatory when rejected (ck_student_leave_request_rejected).';

CREATE INDEX ix_student_leave_request_requested_by_person_id ON attendance.student_leave_request (requested_by_person_id);

CREATE INDEX ix_student_leave_request_file_id ON attendance.student_leave_request (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_student_leave_request_reviewed_by_user_id ON attendance.student_leave_request (reviewed_by_user_id)
WHERE
    reviewed_by_user_id IS NOT NULL;

CREATE INDEX ix_student_leave_request_pending ON attendance.student_leave_request (from_date)
WHERE
    status = 'pending';

-- -----------------------------------------------------------------------------
-- student_attendance — one mark per student per register
-- -----------------------------------------------------------------------------
CREATE TABLE attendance.student_attendance (
    student_attendance_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_attendance_session_id uuid NOT NULL REFERENCES attendance.student_attendance_session (student_attendance_session_id) ON DELETE CASCADE,
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    attendance_type_code core.code NOT NULL REFERENCES attendance.attendance_type (attendance_type_code) ON UPDATE CASCADE,
    minutes_late smallint,
    student_leave_request_id uuid REFERENCES attendance.student_leave_request (student_leave_request_id),
    remarks text,
    marked_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    marked_at timestamptz NOT NULL DEFAULT now(),
    correction_reason text,
    corrected_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_student_attendance_session_student UNIQUE (
        student_attendance_session_id,
        student_id
    ),
    CONSTRAINT ck_student_attendance_minutes_late CHECK (
        minutes_late IS NULL
        OR (
            attendance_type_code = 'L'
            AND minutes_late BETWEEN 1 AND 240
        )
    ),
    CONSTRAINT ck_student_attendance_correction CHECK (
        (corrected_at IS NULL) = (correction_reason IS NULL)
    )
);

COMMENT ON TABLE attendance.student_attendance IS 'Attendance mark of one student on one register. Never deleted; edits after the register is submitted need a correction reason and are audited. The student must be enrolled in the register''s section or registered for its offering (trg_student_attendance_guard).';

COMMENT ON COLUMN attendance.student_attendance.attendance_type_code IS 'Mark (attendance.attendance_type): P, A, L, E, H or OD. An A on a date covered by approved full-day leave is stored as E automatically.';

COMMENT ON COLUMN attendance.student_attendance.minutes_late IS 'Minutes after the bell; only for L marks (ck_student_attendance_minutes_late).';

COMMENT ON COLUMN attendance.student_attendance.student_leave_request_id IS 'Approved leave request that excuses this absence (set automatically for E marks).';

COMMENT ON COLUMN attendance.student_attendance.marked_by_user_id IS 'User who entered the mark (teacher or office).';

COMMENT ON COLUMN attendance.student_attendance.correction_reason IS 'Why a mark changed after the register was submitted; required by trg_student_attendance_guard and set together with corrected_at.';

CREATE INDEX ix_student_attendance_student_id ON attendance.student_attendance (student_id);

CREATE INDEX ix_student_attendance_attendance_type_code ON attendance.student_attendance (attendance_type_code);

CREATE INDEX ix_student_attendance_student_leave_request_id ON attendance.student_attendance (student_leave_request_id)
WHERE
    student_leave_request_id IS NOT NULL;

CREATE INDEX ix_student_attendance_marked_by_user_id ON attendance.student_attendance (marked_by_user_id)
WHERE
    marked_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- staff_attendance — daily attendance of a staff member
-- -----------------------------------------------------------------------------
CREATE TABLE attendance.staff_attendance (
    staff_attendance_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    attendance_date date NOT NULL,
    attendance_type_code core.code NOT NULL REFERENCES attendance.attendance_type (attendance_type_code) ON UPDATE CASCADE,
    check_in_at timestamptz,
    check_out_at timestamptz,
    worked_minutes integer GENERATED ALWAYS AS (
        (
            extract(
                epoch
                FROM (check_out_at - check_in_at)
            ) / 60
        )::integer
    ) STORED,
    capture_method attendance.capture_method NOT NULL DEFAULT 'manual',
    leave_request_id uuid REFERENCES hr.leave_request (leave_request_id),
    marked_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_staff_attendance_staff_date UNIQUE (staff_id, attendance_date),
    CONSTRAINT ck_staff_attendance_check_out CHECK (
        check_out_at IS NULL
        OR (
            check_in_at IS NOT NULL
            AND check_out_at > check_in_at
        )
    ),
    CONSTRAINT ck_staff_attendance_shift_length CHECK (
        check_out_at IS NULL
        OR check_out_at - check_in_at <= interval '20 hours'
    ),
    CONSTRAINT ck_staff_attendance_leave CHECK (
        leave_request_id IS NULL
        OR attendance_type_code IN ('E', 'H')
    )
);

COMMENT ON TABLE attendance.staff_attendance IS 'Daily attendance of a staff member at a campus: mark, check-in and check-out times and capture method. One row per staff member per day (uq_staff_attendance_staff_date). Approved hr leave is linked through leave_request_id.';

COMMENT ON COLUMN attendance.staff_attendance.attendance_type_code IS 'Mark (attendance.attendance_type with applies_to_staff): P, A, L, E (approved leave), H or OD (on duty off campus).';

COMMENT ON COLUMN attendance.staff_attendance.check_in_at IS 'First check-in of the day; NULL for A and E rows (trg_staff_attendance_check).';

COMMENT ON COLUMN attendance.staff_attendance.worked_minutes IS 'Generated: minutes between check-in and check-out; NULL until the staff member checks out.';

COMMENT ON COLUMN attendance.staff_attendance.capture_method IS 'attendance.capture_method: manual, biometric, rfid, mobile_app or import.';

COMMENT ON COLUMN attendance.staff_attendance.leave_request_id IS 'Approved hr.leave_request covering this day; only on E or H rows (ck_staff_attendance_leave).';

COMMENT ON COLUMN attendance.staff_attendance.marked_by_user_id IS 'Office user who entered or corrected a manual row; NULL for device captures.';

CREATE INDEX ix_staff_attendance_campus_id_date ON attendance.staff_attendance (campus_id, attendance_date);

CREATE INDEX ix_staff_attendance_attendance_type_code ON attendance.staff_attendance (attendance_type_code);

CREATE INDEX ix_staff_attendance_leave_request_id ON attendance.staff_attendance (leave_request_id)
WHERE
    leave_request_id IS NOT NULL;

CREATE INDEX ix_staff_attendance_marked_by_user_id ON attendance.staff_attendance (marked_by_user_id)
WHERE
    marked_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Rule: register workflow timestamps (open, submitted, locked; unlock = submitted)
-- -----------------------------------------------------------------------------
CREATE FUNCTION attendance.tg_student_attendance_session_status() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status = OLD.status THEN
        RETURN NEW;
    END IF;
    IF NEW.status = 'open' THEN
        RAISE EXCEPTION 'register % cannot be reopened; corrections are made on the submitted register',
            NEW.student_attendance_session_id
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;
    IF NEW.status = 'submitted' THEN
        NEW.submitted_at := coalesce(NEW.submitted_at, now());
        NEW.locked_at := NULL;
        NEW.locked_by_user_id := NULL;
    ELSIF NEW.status = 'locked' THEN
        NEW.submitted_at := coalesce(NEW.submitted_at, now());
        NEW.locked_at := coalesce(NEW.locked_at, now());
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION attendance.tg_student_attendance_session_status () IS 'BEFORE UPDATE OF status on student_attendance_session: stamps submitted_at and locked_at, clears the lock when the office unlocks (locked back to submitted) and forbids reopening a register (409).';

CREATE TRIGGER trg_student_attendance_session_status
    BEFORE UPDATE OF status ON attendance.student_attendance_session
    FOR EACH ROW EXECUTE FUNCTION attendance.tg_student_attendance_session_status();

-- -----------------------------------------------------------------------------
-- Cross-row rule: a mark may only be written for a student on the register's
-- roster, never on a locked register; corrections after submission need a
-- reason; an A on a date covered by approved leave becomes E.
-- -----------------------------------------------------------------------------
CREATE FUNCTION attendance.tg_student_attendance_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_status        attendance.session_status;
    v_section_id    uuid;
    v_offering_id   uuid;
    v_date          date;
    v_type          attendance.attendance_type%ROWTYPE;
    v_leave_id      uuid;
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'attendance marks are never deleted; correct the mark instead'
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;

    SELECT ses.status, ses.section_id, ses.course_offering_id, ses.session_date
      INTO v_status, v_section_id, v_offering_id, v_date
      FROM attendance.student_attendance_session ses
     WHERE ses.student_attendance_session_id = NEW.student_attendance_session_id;

    IF v_status = 'locked' THEN
        RAISE EXCEPTION 'register % is locked', NEW.student_attendance_session_id
            USING ERRCODE = 'object_not_in_prerequisite_state',
                  HINT = 'Ask the office to unlock the register.';
    END IF;

    SELECT * INTO v_type
      FROM attendance.attendance_type typ
     WHERE typ.attendance_type_code = NEW.attendance_type_code;
    IF NOT v_type.applies_to_students OR NOT v_type.is_active THEN
        RAISE EXCEPTION 'attendance type % cannot be used for students', NEW.attendance_type_code
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'INSERT' OR NEW.student_id <> OLD.student_id THEN
        IF v_section_id IS NOT NULL AND NOT EXISTS (
               SELECT 1 FROM sis.student_enrollment enr
                WHERE enr.student_id = NEW.student_id
                  AND enr.section_id = v_section_id
                  AND enr.status = 'enrolled') THEN
            RAISE EXCEPTION 'student % is not enrolled in the register''s section', NEW.student_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_offering_id IS NOT NULL AND NOT EXISTS (
               SELECT 1 FROM sis.course_registration reg
                WHERE reg.student_id = NEW.student_id
                  AND reg.course_offering_id = v_offering_id
                  AND reg.status IN ('registered', 'completed')) THEN
            RAISE EXCEPTION 'student % is not registered for the register''s course offering', NEW.student_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    -- Approved full-day leave covering the date excuses an absence.
    IF NEW.attendance_type_code = 'A' THEN
        SELECT lvr.student_leave_request_id INTO v_leave_id
          FROM attendance.student_leave_request lvr
         WHERE lvr.student_id = NEW.student_id
           AND lvr.status = 'approved'
           AND NOT lvr.is_half_day
           AND lvr.leave_period @> v_date
         LIMIT 1;
        IF v_leave_id IS NOT NULL THEN
            NEW.attendance_type_code := 'E';
            NEW.student_leave_request_id := v_leave_id;
        END IF;
    END IF;

    IF TG_OP = 'UPDATE' AND v_status = 'submitted'
       AND NEW.attendance_type_code IS DISTINCT FROM OLD.attendance_type_code THEN
        IF NEW.correction_reason IS NULL OR NEW.correction_reason IS NOT DISTINCT FROM OLD.correction_reason THEN
            RAISE EXCEPTION 'a correction reason is required to change a mark on a submitted register'
                USING ERRCODE = 'check_violation';
        END IF;
        NEW.corrected_at := now();
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION attendance.tg_student_attendance_guard () IS 'BEFORE INSERT/UPDATE/DELETE on student_attendance: blocks deletes and locked registers (409), checks the type is a student mark and the student is on the roster (422), auto-excuses absences covered by approved leave and requires a correction reason after submission.';

CREATE TRIGGER trg_student_attendance_guard
    BEFORE INSERT OR UPDATE OR DELETE ON attendance.student_attendance
    FOR EACH ROW EXECUTE FUNCTION attendance.tg_student_attendance_guard();

-- -----------------------------------------------------------------------------
-- Cross-row rule: register head counts follow the marks
-- -----------------------------------------------------------------------------
CREATE FUNCTION attendance.tg_student_attendance_rollup() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE attendance.student_attendance_session ses
       SET marked_count  = cnt.marked,
           present_count = cnt.present,
           absent_count  = cnt.absent,
           late_count    = cnt.late,
           excused_count = cnt.excused
      FROM (SELECT count(*)                                                                         AS marked,
                   count(*) FILTER (WHERE typ.present_weight > 0 AND mk.attendance_type_code <> 'L') AS present,
                   count(*) FILTER (WHERE typ.present_weight = 0 AND NOT typ.is_excused)             AS absent,
                   count(*) FILTER (WHERE mk.attendance_type_code = 'L')                             AS late,
                   count(*) FILTER (WHERE typ.is_excused)                                            AS excused
              FROM attendance.student_attendance mk
              JOIN attendance.attendance_type typ ON typ.attendance_type_code = mk.attendance_type_code
             WHERE mk.student_attendance_session_id = NEW.student_attendance_session_id) cnt
     WHERE ses.student_attendance_session_id = NEW.student_attendance_session_id;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION attendance.tg_student_attendance_rollup () IS 'AFTER INSERT/UPDATE on student_attendance: recomputes the marked, present, absent, late and excused counts of the register.';

CREATE TRIGGER trg_student_attendance_rollup
    AFTER INSERT OR UPDATE OF attendance_type_code ON attendance.student_attendance
    FOR EACH ROW EXECUTE FUNCTION attendance.tg_student_attendance_rollup();

-- -----------------------------------------------------------------------------
-- Cross-row rule: approving leave excuses absences already marked in its range
-- -----------------------------------------------------------------------------
CREATE FUNCTION attendance.tg_student_leave_request_apply() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status = 'approved' AND OLD.status IS DISTINCT FROM 'approved' AND NOT NEW.is_half_day THEN
        UPDATE attendance.student_attendance mk
           SET attendance_type_code     = 'E',
               student_leave_request_id = NEW.student_leave_request_id,
               correction_reason        = CASE WHEN ses.status = 'submitted'
                                               THEN 'Approved leave ' || NEW.student_leave_request_id::text
                                               ELSE mk.correction_reason END
          FROM attendance.student_attendance_session ses
         WHERE ses.student_attendance_session_id = mk.student_attendance_session_id
           AND mk.student_id = NEW.student_id
           AND mk.attendance_type_code = 'A'
           AND ses.status <> 'locked'
           AND NEW.leave_period @> ses.session_date;
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION attendance.tg_student_leave_request_apply () IS 'AFTER UPDATE OF status on student_leave_request: when full-day leave is approved, A marks of the student on unlocked registers inside the leave period become E and point to the request.';

CREATE TRIGGER trg_student_leave_request_apply
    AFTER UPDATE OF status ON attendance.student_leave_request
    FOR EACH ROW EXECUTE FUNCTION attendance.tg_student_leave_request_apply();

-- -----------------------------------------------------------------------------
-- Rule: staff marks must be staff-applicable attendance types
-- -----------------------------------------------------------------------------
CREATE FUNCTION attendance.tg_staff_attendance_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1
                     FROM attendance.attendance_type typ
                    WHERE typ.attendance_type_code = NEW.attendance_type_code
                      AND typ.applies_to_staff
                      AND typ.is_active) THEN
        RAISE EXCEPTION 'attendance type % cannot be used for staff', NEW.attendance_type_code
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.attendance_type_code IN ('A', 'E') AND NEW.check_in_at IS NOT NULL THEN
        RAISE EXCEPTION 'an absent or on-leave staff row cannot have a check-in time'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION attendance.tg_staff_attendance_check () IS 'BEFORE INSERT/UPDATE on staff_attendance: the mark must apply to staff, and absent (A) or leave (E) rows carry no check-in.';

CREATE TRIGGER trg_staff_attendance_check
    BEFORE INSERT OR UPDATE OF attendance_type_code, check_in_at ON attendance.staff_attendance
    FOR EACH ROW EXECUTE FUNCTION attendance.tg_staff_attendance_check();

-- -----------------------------------------------------------------------------
-- Attendance % and the low-attendance alert rule
-- -----------------------------------------------------------------------------
CREATE FUNCTION attendance.fn_student_attendance_pct(p_student_id uuid, p_from date, p_to date)
    RETURNS numeric
    LANGUAGE sql STABLE
AS $$
    SELECT round(100 * sum(typ.present_weight) FILTER (WHERE typ.counts_toward_total)
                 / nullif(count(*) FILTER (WHERE typ.counts_toward_total), 0), 2)
      FROM attendance.student_attendance mk
      JOIN attendance.student_attendance_session ses
        ON ses.student_attendance_session_id = mk.student_attendance_session_id
      JOIN attendance.attendance_type typ ON typ.attendance_type_code = mk.attendance_type_code
     WHERE mk.student_id = p_student_id
       AND ses.period_id IS NULL
       AND ses.session_date BETWEEN p_from AND p_to;
$$;

COMMENT ON FUNCTION attendance.fn_student_attendance_pct (uuid, date, date) IS 'Daily-register attendance % of a student between two dates: sum of present_weight over the number of marks that count toward the total (E excluded). NULL when there are no marks.';

CREATE FUNCTION attendance.fn_low_attendance_threshold(p_campus_id uuid) RETURNS numeric
    LANGUAGE sql STABLE
AS $$
    SELECT coalesce((core.fn_setting('attendance', 'low_attendance_threshold_pct', p_campus_id) #>> '{}')::numeric,
                    75.00);
$$;

COMMENT ON FUNCTION attendance.fn_low_attendance_threshold (uuid) IS 'Low-attendance threshold % for a campus: core.setting attendance/low_attendance_threshold_pct (campus row first, then org-wide), default 75.';

CREATE FUNCTION attendance.fn_low_attendance_students(p_campus_id uuid, p_from date, p_to date,
                                                      p_threshold numeric DEFAULT NULL)
    RETURNS TABLE (student_id uuid, section_id uuid, course_offering_id uuid, marked_sessions bigint,
                   absent_sessions bigint, attendance_pct numeric, threshold_pct numeric)
    LANGUAGE sql STABLE
AS $$
    WITH th AS (
        SELECT coalesce(p_threshold, attendance.fn_low_attendance_threshold(p_campus_id)) AS pct
    ), agg AS (
        SELECT mk.student_id, ses.section_id, ses.course_offering_id,
               count(*) FILTER (WHERE typ.counts_toward_total)                       AS marked_sessions,
               count(*) FILTER (WHERE typ.present_weight = 0 AND NOT typ.is_excused) AS absent_sessions,
               round(100 * sum(typ.present_weight) FILTER (WHERE typ.counts_toward_total)
                     / nullif(count(*) FILTER (WHERE typ.counts_toward_total), 0), 2) AS attendance_pct
          FROM attendance.student_attendance mk
          JOIN attendance.student_attendance_session ses
            ON ses.student_attendance_session_id = mk.student_attendance_session_id
          JOIN attendance.attendance_type typ ON typ.attendance_type_code = mk.attendance_type_code
         WHERE ses.campus_id = p_campus_id
           AND (ses.course_offering_id IS NOT NULL OR ses.period_id IS NULL)
           AND ses.session_date BETWEEN p_from AND p_to
         GROUP BY mk.student_id, ses.section_id, ses.course_offering_id
    )
    SELECT agg.student_id, agg.section_id, agg.course_offering_id, agg.marked_sessions,
           agg.absent_sessions, agg.attendance_pct, th.pct
      FROM agg CROSS JOIN th
     WHERE agg.attendance_pct < th.pct
     ORDER BY agg.attendance_pct;
$$;

COMMENT ON FUNCTION attendance.fn_low_attendance_students (uuid, date, date, numeric) IS 'Low-attendance alert rule: students of a campus whose attendance % between two dates is below the threshold (argument, else fn_low_attendance_threshold). K-12 uses the daily section registers, higher-ed each course offering''s lecture registers, so a City student appears once per offering. Feeds the alert list and the guardian notification job.';

-- =============================================================================
-- 20 · exam — assessment types and weights, exams and sittings, marks,
--             course results (GPA/CGPA) and report cards
-- Module doc: docs/modules/20-exam.md
-- Depends on: core (campus, room), people (person), iam (app_user), docs (file),
--             hr (staff), academic (academic_year, term, course, course_offering,
--             grading_scheme_band), sis (student, student_enrollment,
--             course_registration).
-- Workflow: an exam (one assessment window of a term) has one sitting per course
-- offering (exam_schedule). Teachers enter student_mark rows, submit the sheet,
-- the HOD or registrar verifies it, and the exam is published once every sitting
-- is submitted. Course results roll the weighted assessments of an offering into
-- a percentage, letter grade and grade point; GPA and CGPA are credit-weighted
-- averages of published results. Report cards are the published, per-term
-- document of a student (docs.file) with teacher and principal remarks.
-- Marks, results and report cards are never deleted (97_db_roles_grants.sql)
-- and are audited (95_triggers.sql).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs (shared: exam.result_status in 02_types.sql)
-- -----------------------------------------------------------------------------
CREATE TYPE exam.assessment_category AS ENUM ('formative', 'summative', 'practical', 'coursework');

COMMENT ON TYPE exam.assessment_category IS 'Kind of assessment: formative (unit tests, quizzes), summative (mid-term, end-term, semester exams), practical (lab, viva) or coursework (assignments, projects).';

CREATE TYPE exam.exam_status AS ENUM ('draft', 'scheduled', 'ongoing', 'marks_entry', 'published', 'cancelled');

COMMENT ON TYPE exam.exam_status IS 'Exam workflow: draft, scheduled (timetable released), ongoing (papers being written), marks_entry, published (results visible to students and guardians; final) or cancelled.';

CREATE TYPE exam.schedule_status AS ENUM ('scheduled', 'held', 'postponed', 'cancelled');

COMMENT ON TYPE exam.schedule_status IS 'State of one sitting: scheduled, held, postponed (new date pending) or cancelled.';

CREATE TYPE exam.marks_status AS ENUM ('not_started', 'in_progress', 'submitted', 'verified');

COMMENT ON TYPE exam.marks_status IS 'Mark sheet of a sitting: not_started, in_progress (first mark entered), submitted by the teacher, verified by the HOD or registrar (no further edits).';

CREATE TYPE exam.course_result_status AS ENUM ('provisional', 'under_review', 'published', 'withheld');

COMMENT ON TYPE exam.course_result_status IS 'Publication state of a course result: provisional (running or computed, not visible), under_review (re-evaluation requested), published (counts toward GPA/CGPA), withheld (held back, e.g. pending fees or a disciplinary case).';

CREATE TYPE exam.report_card_kind AS ENUM ('progress', 'term_end', 'annual');

COMMENT ON TYPE exam.report_card_kind IS 'Report card type: progress (after one exam, e.g. mid-term), term_end or annual.';

CREATE TYPE exam.report_card_status AS ENUM ('draft', 'generated', 'published', 'withdrawn');

COMMENT ON TYPE exam.report_card_status IS 'Report card workflow: draft (remarks being collected), generated (snapshot computed, awaiting review and the principal''s remark), published (visible to the student and guardians; immutable), withdrawn (replaced by a corrected card).';

CREATE TYPE exam.remark_kind AS ENUM ('class_teacher', 'subject_teacher', 'principal', 'counsellor');

COMMENT ON TYPE exam.remark_kind IS 'Author role of a report card remark.';

-- -----------------------------------------------------------------------------
-- assessment_type (L) — unit test, mid-term, end-term, quiz, assignment, …
-- -----------------------------------------------------------------------------
CREATE TABLE exam.assessment_type (
    assessment_type_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    category exam.assessment_category NOT NULL,
    is_scheduled_exam boolean NOT NULL DEFAULT true,
    default_max_marks numeric(6, 2),
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_assessment_type_code CHECK (
        assessment_type_code ~ '^[a-z][a-z0-9_]*$'
    ),
    CONSTRAINT ck_assessment_type_default_max_marks CHECK (
        default_max_marks > 0
        AND default_max_marks <= 1000
    )
);

COMMENT ON TABLE exam.assessment_type IS 'Lookup: kinds of assessment (unit_test, mid_term, end_term, quiz, assignment, practical, mid_semester, end_semester, …) used by exams and by the per-offering weighting scheme.';

COMMENT ON COLUMN exam.assessment_type.category IS 'exam.assessment_category: formative, summative, practical or coursework.';

COMMENT ON COLUMN exam.assessment_type.is_scheduled_exam IS 'True when the assessment is a timed sitting with an exam_schedule (tests, exams); false for continuous coursework whose marks are entered against a placeholder sitting.';

COMMENT ON COLUMN exam.assessment_type.default_max_marks IS 'Default maximum marks proposed when a sitting of this type is scheduled.';

-- -----------------------------------------------------------------------------
-- assessment_weight — weighting scheme of a course offering (sums to ≤ 100 %)
-- -----------------------------------------------------------------------------
CREATE TABLE exam.assessment_weight (
    assessment_weight_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id),
    assessment_type_code core.code NOT NULL REFERENCES exam.assessment_type (assessment_type_code) ON UPDATE CASCADE,
    weight_pct core.percentage NOT NULL,
    best_of_count smallint,
    is_mandatory boolean NOT NULL DEFAULT true,
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_assessment_weight_offering_type UNIQUE (
        course_offering_id,
        assessment_type_code
    ),
    CONSTRAINT ck_assessment_weight_weight_pct CHECK (
        weight_pct > 0
        AND weight_pct <= 100
    ),
    CONSTRAINT ck_assessment_weight_best_of_count CHECK (
        best_of_count BETWEEN 1 AND 20
    )
);

COMMENT ON TABLE exam.assessment_weight IS 'Weighting scheme of a course offering: the share of the final percentage each assessment type carries (e.g. MATH7-7B: unit tests 20 % best two of three, mid-term 30 %, end-term 40 %, assignments 10 %). The weights of an offering never exceed 100 % (trg_assessment_weight_total).';

COMMENT ON COLUMN exam.assessment_weight.weight_pct IS 'Share of the course percentage, 0 < weight ≤ 100; the sum per offering is at most 100.';

COMMENT ON COLUMN exam.assessment_weight.best_of_count IS 'Only the best N sittings of this type count (e.g. best 2 of 3 unit tests); NULL = all sittings are averaged.';

COMMENT ON COLUMN exam.assessment_weight.is_mandatory IS 'A missing (absent) mandatory component makes the course result incomplete instead of counting as zero.';

CREATE INDEX ix_assessment_weight_assessment_type_code ON exam.assessment_weight (assessment_type_code);

-- -----------------------------------------------------------------------------
-- exam — one assessment window of a term at a campus
-- -----------------------------------------------------------------------------
CREATE TABLE exam.exam (
    exam_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    term_id uuid NOT NULL,
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    assessment_type_code core.code NOT NULL REFERENCES exam.assessment_type (assessment_type_code) ON UPDATE CASCADE,
    code varchar(30) NOT NULL,
    name text NOT NULL,
    description text,
    start_date date NOT NULL,
    end_date date NOT NULL,
    exam_window daterange GENERATED ALWAYS AS (
        daterange (start_date, end_date, '[]')
    ) STORED,
    status exam.exam_status NOT NULL DEFAULT 'draft',
    marks_entry_due_on date,
    results_planned_on date,
    published_at timestamptz,
    published_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    cancelled_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_exam_code UNIQUE (code),
    CONSTRAINT fk_exam_term FOREIGN KEY (term_id, academic_year_id) REFERENCES academic.term (term_id, academic_year_id),
    CONSTRAINT ck_exam_dates CHECK (end_date >= start_date),
    CONSTRAINT ck_exam_length CHECK (end_date - start_date <= 31),
    CONSTRAINT ck_exam_marks_entry_due CHECK (
        marks_entry_due_on >= end_date
    ),
    CONSTRAINT ck_exam_results_planned CHECK (
        results_planned_on >= end_date
    ),
    CONSTRAINT ck_exam_published CHECK (
        (status = 'published') = (published_at IS NOT NULL)
    ),
    CONSTRAINT ck_exam_cancelled CHECK (
        (status = 'cancelled') = (cancelled_reason IS NOT NULL)
    )
);

COMMENT ON TABLE exam.exam IS 'An exam: one assessment window of a term at a campus (e.g. "Term 1 Mid-Term Examination 2026", 21–25 Sep). Each paper is an exam_schedule row. The window lies inside the term (trg_exam_check); publication is final and requires every sitting''s marks to be submitted.';

COMMENT ON COLUMN exam.exam.term_id IS 'Term or semester of the exam; (term_id, academic_year_id) is a composite FK so the year cannot disagree with the term (fk_exam_term).';

COMMENT ON COLUMN exam.exam.assessment_type_code IS 'Assessment type (exam.assessment_type) the marks count toward in the weighting scheme of each offering.';

COMMENT ON COLUMN exam.exam.code IS 'Short unique code, e.g. GW-N-T1-MID-2026.';

COMMENT ON COLUMN exam.exam.exam_window IS 'Generated: inclusive daterange [start_date, end_date]; must lie inside the term''s span.';

COMMENT ON COLUMN exam.exam.status IS 'exam.exam_status: draft, scheduled, ongoing, marks_entry, published (final), cancelled. Only marks_entry can move to published (trg_exam_check, 409 otherwise).';

COMMENT ON COLUMN exam.exam.marks_entry_due_on IS 'Deadline for teachers to submit mark sheets; shown on the marks-entry screen.';

COMMENT ON COLUMN exam.exam.results_planned_on IS 'Planned result publication date announced to guardians.';

COMMENT ON COLUMN exam.exam.published_at IS 'Set exactly when the status is published (ck_exam_published); students and guardians see marks from then on.';

COMMENT ON COLUMN exam.exam.cancelled_reason IS 'Mandatory exactly when the exam is cancelled (ck_exam_cancelled).';

CREATE INDEX ix_exam_academic_year_id ON exam.exam (academic_year_id);

CREATE INDEX ix_exam_term_id ON exam.exam (term_id, academic_year_id);

CREATE INDEX ix_exam_campus_id_start_date ON exam.exam (campus_id, start_date);

CREATE INDEX ix_exam_assessment_type_code ON exam.exam (assessment_type_code);

CREATE INDEX ix_exam_published_by_user_id ON exam.exam (published_by_user_id)
WHERE
    published_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- exam_schedule — one sitting (paper) of an exam for a course offering
-- -----------------------------------------------------------------------------
CREATE TABLE exam.exam_schedule (
    exam_schedule_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    exam_id uuid NOT NULL REFERENCES exam.exam (exam_id) ON DELETE CASCADE,
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id),
    room_id uuid REFERENCES core.room (room_id),
    exam_date date NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    sitting tsrange GENERATED ALWAYS AS (
        tsrange (
            exam_date + start_time,
            exam_date + end_time,
            '[)'
        )
    ) STORED,
    max_marks numeric(6, 2) NOT NULL,
    pass_marks numeric(6, 2),
    invigilator_staff_id uuid REFERENCES hr.staff (staff_id),
    status exam.schedule_status NOT NULL DEFAULT 'scheduled',
    marks_status exam.marks_status NOT NULL DEFAULT 'not_started',
    marks_submitted_at timestamptz,
    marks_verified_at timestamptz,
    marks_verified_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    instructions text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_exam_schedule_exam_offering UNIQUE (exam_id, course_offering_id),
    CONSTRAINT ck_exam_schedule_times CHECK (end_time > start_time),
    CONSTRAINT ck_exam_schedule_max_marks CHECK (
        max_marks > 0
        AND max_marks <= 1000
    ),
    CONSTRAINT ck_exam_schedule_pass_marks CHECK (
        pass_marks >= 0
        AND pass_marks <= max_marks
    ),
    CONSTRAINT ck_exam_schedule_marks_submitted CHECK (
        (
            marks_status IN ('submitted', 'verified')
        ) = (
            marks_submitted_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_exam_schedule_marks_verified CHECK (
        (marks_status = 'verified') = (
            marks_verified_at IS NOT NULL
            AND marks_verified_by_user_id IS NOT NULL
        )
    ),
    CONSTRAINT ck_exam_schedule_cancelled_marks CHECK (
        status <> 'cancelled'
        OR marks_status = 'not_started'
    ),
    CONSTRAINT ex_exam_schedule_room_overlap EXCLUDE USING gist (
        room_id
        WITH
            =,
            sitting
        WITH
            &&,
            exam_id
        WITH
            <>
    )
    WHERE (
            room_id IS NOT NULL
            AND status IN ('scheduled', 'held')
        ),
        CONSTRAINT ex_exam_schedule_invigilator_overlap EXCLUDE USING gist (
            invigilator_staff_id
            WITH
                =,
                sitting
            WITH
                &&
        )
    WHERE (
            invigilator_staff_id IS NOT NULL
            AND status IN ('scheduled', 'held')
        )
);

COMMENT ON TABLE exam.exam_schedule IS 'One sitting (paper) of an exam for a course offering: date, time, room, invigilator, maximum and pass marks, and the mark-sheet workflow (marks_status). A room may host several offerings of the same exam at once (a hall) but never two different exams (ex_exam_schedule_room_overlap); an invigilator is never double-booked.';

COMMENT ON COLUMN exam.exam_schedule.sitting IS 'Generated: [exam_date + start_time, exam_date + end_time) used by the room and invigilator exclusion constraints.';

COMMENT ON COLUMN exam.exam_schedule.max_marks IS 'Maximum marks of the paper; marks above it are rejected with 422 (trg_student_mark_check).';

COMMENT ON COLUMN exam.exam_schedule.pass_marks IS 'Minimum marks to pass the paper; NULL = the grading scheme''s pass percentage applies.';

COMMENT ON COLUMN exam.exam_schedule.invigilator_staff_id IS 'Chief invigilator of the sitting (hr.staff).';

COMMENT ON COLUMN exam.exam_schedule.status IS 'exam.schedule_status: scheduled, held, postponed, cancelled. A sitting must fall inside the exam window unless postponed (trg_exam_schedule_check).';

COMMENT ON COLUMN exam.exam_schedule.marks_status IS 'exam.marks_status: not_started, in_progress (set by the first mark), submitted, verified. A verified sheet is read-only (409); after submission each change needs a moderation reason.';

COMMENT ON COLUMN exam.exam_schedule.marks_submitted_at IS 'When the teacher submitted the mark sheet; set exactly for submitted and verified sheets.';

COMMENT ON COLUMN exam.exam_schedule.marks_verified_by_user_id IS 'HOD or registrar who verified the mark sheet; set together with marks_verified_at.';

CREATE INDEX ix_exam_schedule_course_offering_id ON exam.exam_schedule (course_offering_id);

CREATE INDEX ix_exam_schedule_room_id ON exam.exam_schedule (room_id, exam_date)
WHERE
    room_id IS NOT NULL;

CREATE INDEX ix_exam_schedule_invigilator_staff_id ON exam.exam_schedule (invigilator_staff_id)
WHERE
    invigilator_staff_id IS NOT NULL;

CREATE INDEX ix_exam_schedule_marks_verified_by_user_id ON exam.exam_schedule (marks_verified_by_user_id)
WHERE
    marks_verified_by_user_id IS NOT NULL;

CREATE INDEX ix_exam_schedule_exam_date ON exam.exam_schedule (exam_date);

-- -----------------------------------------------------------------------------
-- student_mark — marks of one student in one sitting
-- -----------------------------------------------------------------------------
CREATE TABLE exam.student_mark (
    student_mark_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    exam_schedule_id uuid NOT NULL REFERENCES exam.exam_schedule (exam_schedule_id),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    marks_obtained numeric(6, 2),
    is_absent boolean NOT NULL DEFAULT false,
    is_exempt boolean NOT NULL DEFAULT false,
    percentage core.percentage,
    grade_label varchar(5),
    entered_by_staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    entered_at timestamptz NOT NULL DEFAULT now(),
    original_marks numeric(6, 2),
    moderation_reason text,
    moderated_at timestamptz,
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_student_mark_schedule_student UNIQUE (exam_schedule_id, student_id),
    CONSTRAINT ck_student_mark_absent_exempt CHECK (
        NOT (
            is_absent
            AND is_exempt
        )
    ),
    CONSTRAINT ck_student_mark_value CHECK (
        (
            is_absent
            OR is_exempt
        ) = (marks_obtained IS NULL)
    ),
    CONSTRAINT ck_student_mark_non_negative CHECK (marks_obtained >= 0),
    CONSTRAINT ck_student_mark_original CHECK (original_marks >= 0),
    CONSTRAINT ck_student_mark_moderation CHECK (
        (moderated_at IS NULL) = (moderation_reason IS NULL)
    )
);

COMMENT ON TABLE exam.student_mark IS 'Marks of one student in one sitting. Never deleted. The student must be on the offering''s roster, the marks may not exceed the sitting''s max_marks (422) and nothing changes once the sheet is verified or the exam is published (409) — all enforced by trg_student_mark_check, which also derives percentage and grade_label from the offering''s grading scheme.';

COMMENT ON COLUMN exam.student_mark.marks_obtained IS 'Raw marks, 0 ≤ marks ≤ exam_schedule.max_marks; NULL exactly when the student was absent or exempt (ck_student_mark_value).';

COMMENT ON COLUMN exam.student_mark.is_absent IS 'Absent from the sitting; counts as incomplete for a mandatory component, never as zero.';

COMMENT ON COLUMN exam.student_mark.is_exempt IS 'Exempted (medical or approved reason); the component is re-weighted over the remaining ones.';

COMMENT ON COLUMN exam.student_mark.percentage IS 'Derived by trg_student_mark_check: 100 × marks_obtained ÷ max_marks, 2 decimals.';

COMMENT ON COLUMN exam.student_mark.grade_label IS 'Derived by trg_student_mark_check from the band of the offering''s grading scheme (academic.grading_scheme_band) that contains the percentage.';

COMMENT ON COLUMN exam.student_mark.entered_by_staff_id IS 'Teacher who entered the mark (subject teacher, or the office for coursework imports).';

COMMENT ON COLUMN exam.student_mark.original_marks IS 'Marks before the first moderation after submission; kept for re-evaluation history.';

COMMENT ON COLUMN exam.student_mark.moderation_reason IS 'Why marks changed after the sheet was submitted (re-evaluation, totalling error); required then and set together with moderated_at.';

CREATE INDEX ix_student_mark_student_id ON exam.student_mark (student_id);

CREATE INDEX ix_student_mark_entered_by_staff_id ON exam.student_mark (entered_by_staff_id);

-- -----------------------------------------------------------------------------
-- course_result — final (or running) result of a student in a course offering
-- -----------------------------------------------------------------------------
CREATE TABLE exam.course_result (
    course_result_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id),
    term_id uuid NOT NULL REFERENCES academic.term (term_id),
    percentage core.percentage,
    letter_grade varchar(5),
    grade_point numeric(3, 2),
    credits_attempted numeric(4, 1),
    credits_earned numeric(4, 1),
    quality_points numeric(6, 2) GENERATED ALWAYS AS (
        grade_point * credits_attempted
    ) STORED,
    result exam.result_status,
    status exam.course_result_status NOT NULL DEFAULT 'provisional',
    is_published boolean GENERATED ALWAYS AS (status = 'published') STORED,
    class_rank smallint,
    computed_at timestamptz NOT NULL DEFAULT now(),
    published_at timestamptz,
    published_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_course_result_student_offering UNIQUE (
        student_id,
        course_offering_id
    ),
    CONSTRAINT ck_course_result_grade_point CHECK (grade_point BETWEEN 0 AND 4),
    CONSTRAINT ck_course_result_credits CHECK (
        credits_attempted >= 0
        AND credits_earned >= 0
        AND credits_earned <= credits_attempted
    ),
    CONSTRAINT ck_course_result_credits_earned CHECK (
        result = 'pass'
        OR credits_earned IS NULL
        OR credits_earned = 0
    ),
    CONSTRAINT ck_course_result_published CHECK (
        status <> 'published'
        OR (
            published_at IS NOT NULL
            AND result IS NOT NULL
        )
    ),
    CONSTRAINT ck_course_result_withheld CHECK (
        (status = 'withheld') = (
            result IS NOT DISTINCT FROM 'withheld'
        )
    ),
    CONSTRAINT ck_course_result_class_rank CHECK (class_rank >= 1)
);

COMMENT ON TABLE exam.course_result IS 'Result of a student in a course offering: weighted percentage (exam.fn_weighted_percentage), letter grade and grade point from the offering''s grading scheme, credits and outcome. Provisional rows are running results; only published rows count toward GPA and CGPA (exam.fn_term_gpa, exam.fn_student_cgpa).';

COMMENT ON COLUMN exam.course_result.term_id IS 'Term or semester of the offering (redundant for GPA queries); must equal course_offering.term_id (trg_course_result_check).';

COMMENT ON COLUMN exam.course_result.percentage IS 'Weighted course percentage over the assessment components (exam.assessment_weight).';

COMMENT ON COLUMN exam.course_result.letter_grade IS 'Grade label of the band containing the percentage; filled by trg_course_result_check when NULL.';

COMMENT ON COLUMN exam.course_result.grade_point IS 'Grade point on the 4.0 scale (academic.grading_scheme_band.grade_point); filled by trg_course_result_check when NULL.';

COMMENT ON COLUMN exam.course_result.credits_attempted IS 'Credits of the course (academic.course.credits), defaulted by trg_course_result_check; NULL for non-credit K-12 subjects.';

COMMENT ON COLUMN exam.course_result.credits_earned IS 'Credits earned: credits_attempted when the result is pass, otherwise 0 (ck_course_result_credits_earned).';

COMMENT ON COLUMN exam.course_result.quality_points IS 'Generated: grade_point × credits_attempted; GPA = sum(quality_points) ÷ sum(credits_attempted) over published results.';

COMMENT ON COLUMN exam.course_result.result IS 'Shared ENUM exam.result_status: pass, fail, incomplete (mandatory component missing or course still running), withheld.';

COMMENT ON COLUMN exam.course_result.status IS 'exam.course_result_status: provisional, under_review, published, withheld. withheld status and withheld result always go together (ck_course_result_withheld).';

COMMENT ON COLUMN exam.course_result.is_published IS 'Generated: true when status = published; used by GPA, transcripts and the partner placement eligibility filter.';

COMMENT ON COLUMN exam.course_result.class_rank IS 'Rank of the student among the offering''s published results (1 = top), stored when results are published.';

COMMENT ON COLUMN exam.course_result.computed_at IS 'When the percentage and grade were last recomputed from the marks.';

CREATE INDEX ix_course_result_course_offering_id ON exam.course_result (course_offering_id);

CREATE INDEX ix_course_result_term_id ON exam.course_result (term_id);

CREATE INDEX ix_course_result_published_by_user_id ON exam.course_result (published_by_user_id)
WHERE
    published_by_user_id IS NOT NULL;

CREATE INDEX ix_course_result_student_published ON exam.course_result (student_id, term_id)
WHERE
    status = 'published';

-- -----------------------------------------------------------------------------
-- report_card — the published per-term report of a student
-- -----------------------------------------------------------------------------
CREATE TABLE exam.report_card (
    report_card_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    student_enrollment_id uuid NOT NULL,
    term_id uuid NOT NULL REFERENCES academic.term (term_id),
    exam_id uuid REFERENCES exam.exam (exam_id),
    kind exam.report_card_kind NOT NULL DEFAULT 'term_end',
    status exam.report_card_status NOT NULL DEFAULT 'draft',
    overall_percentage core.percentage,
    overall_grade varchar(5),
    gpa numeric(4, 2),
    class_rank smallint,
    class_size smallint,
    attendance_pct core.percentage,
    days_present numeric(5, 1),
    working_days smallint,
    file_id uuid REFERENCES docs.file (file_id),
    generated_at timestamptz,
    published_at timestamptz,
    published_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    withdrawn_reason text,
    acknowledged_at timestamptz,
    acknowledged_by_person_id uuid REFERENCES people.person (person_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT fk_report_card_enrollment FOREIGN KEY (
        student_enrollment_id,
        student_id
    ) REFERENCES sis.student_enrollment (
        student_enrollment_id,
        student_id
    ),
    CONSTRAINT ck_report_card_progress_exam CHECK (
        kind <> 'progress'
        OR exam_id IS NOT NULL
    ),
    CONSTRAINT ck_report_card_generated CHECK (
        status = 'draft'
        OR generated_at IS NOT NULL
    ),
    CONSTRAINT ck_report_card_published CHECK (
        status <> 'published'
        OR (
            published_at IS NOT NULL
            AND file_id IS NOT NULL
        )
    ),
    CONSTRAINT ck_report_card_withdrawn CHECK (
        (status = 'withdrawn') = (withdrawn_reason IS NOT NULL)
    ),
    CONSTRAINT ck_report_card_gpa CHECK (gpa BETWEEN 0 AND 4),
    CONSTRAINT ck_report_card_rank CHECK (
        class_rank >= 1
        AND class_rank <= class_size
    ),
    CONSTRAINT ck_report_card_days CHECK (
        days_present >= 0
        AND days_present <= working_days
    ),
    CONSTRAINT ck_report_card_acknowledged CHECK (
        (acknowledged_at IS NULL) = (
            acknowledged_by_person_id IS NULL
        )
    ),
    CONSTRAINT ck_report_card_acknowledged_published CHECK (
        acknowledged_at IS NULL
        OR published_at IS NOT NULL
    )
);

COMMENT ON TABLE exam.report_card IS 'Report card of a student for a term: progress (after one exam), term_end or annual. Snapshot of overall percentage, grade, GPA, rank and attendance, rendered as a PDF (docs.file). Published cards are immutable (trg_report_card_guard, 409); a correction withdraws the card and issues a new one (uix_report_card_current).';

COMMENT ON COLUMN exam.report_card.student_enrollment_id IS 'Enrollment (section, grade) the card belongs to; (student_enrollment_id, student_id) is a composite FK so the two can never disagree (fk_report_card_enrollment).';

COMMENT ON COLUMN exam.report_card.exam_id IS 'Exam a progress report is based on (mandatory for kind progress); NULL for term_end and annual cards that cover the whole term.';

COMMENT ON COLUMN exam.report_card.kind IS 'exam.report_card_kind: progress, term_end, annual.';

COMMENT ON COLUMN exam.report_card.status IS 'exam.report_card_status: draft, generated, published (needs published_at and file_id; a progress card also needs its exam published), withdrawn (needs withdrawn_reason).';

COMMENT ON COLUMN exam.report_card.overall_percentage IS 'Snapshot: mean percentage over the subjects on the card.';

COMMENT ON COLUMN exam.report_card.overall_grade IS 'Snapshot: grade label of the overall percentage in the student''s grading scheme.';

COMMENT ON COLUMN exam.report_card.gpa IS 'Snapshot: term GPA (credit-based programs) at generation time.';

COMMENT ON COLUMN exam.report_card.attendance_pct IS 'Snapshot: attendance % of the period (attendance.fn_student_attendance_pct) at generation time.';

COMMENT ON COLUMN exam.report_card.days_present IS 'Snapshot: present days (half-days count 0.5) out of working_days.';

COMMENT ON COLUMN exam.report_card.file_id IS 'Rendered PDF of the card (docs.file), mandatory once published.';

COMMENT ON COLUMN exam.report_card.withdrawn_reason IS 'Why a card was withdrawn; mandatory exactly when withdrawn.';

COMMENT ON COLUMN exam.report_card.acknowledged_at IS 'When a guardian (or adult student) acknowledged the published card in the portal.';

COMMENT ON COLUMN exam.report_card.acknowledged_by_person_id IS 'Guardian or student who acknowledged the card; set together with acknowledged_at.';

CREATE INDEX ix_report_card_student_enrollment_id ON exam.report_card (
    student_enrollment_id,
    student_id
);

CREATE INDEX ix_report_card_term_id ON exam.report_card (term_id);

CREATE INDEX ix_report_card_exam_id ON exam.report_card (exam_id)
WHERE
    exam_id IS NOT NULL;

CREATE INDEX ix_report_card_file_id ON exam.report_card (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_report_card_published_by_user_id ON exam.report_card (published_by_user_id)
WHERE
    published_by_user_id IS NOT NULL;

CREATE INDEX ix_report_card_acknowledged_by_person_id ON exam.report_card (acknowledged_by_person_id)
WHERE
    acknowledged_by_person_id IS NOT NULL;

CREATE UNIQUE INDEX uix_report_card_current ON exam.report_card (
    student_id,
    term_id,
    kind,
    exam_id
) NULLS NOT DISTINCT
WHERE
    status <> 'withdrawn';

-- -----------------------------------------------------------------------------
-- report_card_remark — teacher, principal and counsellor remarks on a card
-- -----------------------------------------------------------------------------
CREATE TABLE exam.report_card_remark (
    report_card_remark_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    report_card_id uuid NOT NULL REFERENCES exam.report_card (report_card_id) ON DELETE CASCADE,
    remark_by_staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    remark_kind exam.remark_kind NOT NULL,
    course_offering_id uuid REFERENCES academic.course_offering (course_offering_id),
    remark text NOT NULL,
    areas_to_improve text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_report_card_remark_kind UNIQUE NULLS NOT DISTINCT (
        report_card_id,
        remark_kind,
        course_offering_id
    ),
    CONSTRAINT ck_report_card_remark_subject CHECK (
        (
            remark_kind = 'subject_teacher'
        ) = (
            course_offering_id IS NOT NULL
        )
    ),
    CONSTRAINT ck_report_card_remark_length CHECK (
        length(btrim(remark)) BETWEEN 5 AND 1000
    )
);

COMMENT ON TABLE exam.report_card_remark IS 'Remark on a report card by the class teacher, a subject teacher (per offering), the principal or the counsellor. One remark per kind and offering (uq_report_card_remark_kind); remarks of a published or withdrawn card are frozen (trg_report_card_remark_guard, 409).';

COMMENT ON COLUMN exam.report_card_remark.remark_by_staff_id IS 'Staff member who wrote the remark.';

COMMENT ON COLUMN exam.report_card_remark.remark_kind IS 'exam.remark_kind: class_teacher, subject_teacher, principal, counsellor.';

COMMENT ON COLUMN exam.report_card_remark.course_offering_id IS 'Subject of a subject_teacher remark; set exactly for that kind (ck_report_card_remark_subject).';

COMMENT ON COLUMN exam.report_card_remark.areas_to_improve IS 'Optional development points printed under the remark.';

CREATE INDEX ix_report_card_remark_remark_by_staff_id ON exam.report_card_remark (remark_by_staff_id);

CREATE INDEX ix_report_card_remark_course_offering_id ON exam.report_card_remark (course_offering_id)
WHERE
    course_offering_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Helper: grade band of a percentage in a grading scheme
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.fn_grade_band(p_grading_scheme_id uuid, p_percentage numeric)
    RETURNS TABLE (grade_label varchar, grade_point numeric, is_passing boolean)
    LANGUAGE sql STABLE
AS $$
    SELECT band.grade_label, band.grade_point, band.is_passing
      FROM academic.grading_scheme_band band
     WHERE band.grading_scheme_id = p_grading_scheme_id
       AND band.percentage_range @> round(p_percentage, 2)
     ORDER BY band.min_percentage DESC
     LIMIT 1;
$$;

COMMENT ON FUNCTION exam.fn_grade_band (uuid, numeric) IS 'Band of a grading scheme containing a percentage (rounded to 2 decimals): grade label, grade point and whether it passes. No row when the scheme has no matching band.';

CREATE FUNCTION exam.fn_offering_grading_scheme(p_course_offering_id uuid, p_student_id uuid DEFAULT NULL)
    RETURNS uuid
    LANGUAGE sql STABLE
AS $$
    SELECT coalesce(
               ofr.grading_scheme_id,
               (SELECT prg.grading_scheme_id
                  FROM academic.section sec
                  JOIN academic.grade_level grl ON grl.grade_level_id = sec.grade_level_id
                  JOIN academic.program prg ON prg.program_id = grl.program_id
                 WHERE sec.section_id = ofr.section_id),
               (SELECT prg.grading_scheme_id
                  FROM sis.student_enrollment enr
                  JOIN academic.program prg ON prg.program_id = enr.program_id
                 WHERE enr.student_id = p_student_id
                   AND enr.campus_id = ofr.campus_id
                   AND enr.academic_year_id = ofr.academic_year_id
                 ORDER BY enr.enrolled_on DESC
                 LIMIT 1))
      FROM academic.course_offering ofr
     WHERE ofr.course_offering_id = p_course_offering_id;
$$;

COMMENT ON FUNCTION exam.fn_offering_grading_scheme (uuid, uuid) IS 'Grading scheme that applies to an offering: its own override, else the program of its section''s grade level (K-12), else the program of the student''s enrollment in that year and campus (open higher-ed offerings).';

-- -----------------------------------------------------------------------------
-- Rule: weights of an offering never exceed 100 %
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.tg_assessment_weight_total() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_total numeric;
BEGIN
    SELECT coalesce(sum(wgt.weight_pct), 0) INTO v_total
      FROM exam.assessment_weight wgt
     WHERE wgt.course_offering_id = NEW.course_offering_id;
    IF v_total > 100 THEN
        RAISE EXCEPTION 'assessment weights of offering % add up to % %%, more than 100 %%', NEW.course_offering_id, v_total
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION exam.tg_assessment_weight_total () IS 'AFTER INSERT/UPDATE on assessment_weight: the weights of one course offering may not add up to more than 100 % (422).';

CREATE TRIGGER trg_assessment_weight_total
    AFTER INSERT OR UPDATE OF weight_pct, course_offering_id ON exam.assessment_weight
    FOR EACH ROW EXECUTE FUNCTION exam.tg_assessment_weight_total();

-- -----------------------------------------------------------------------------
-- Rule: exam window inside the term; status workflow and publication gate
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.tg_exam_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_term_span   daterange;
    v_term_campus uuid;
    v_pending     integer;
BEGIN
    SELECT trm.span, trm.campus_id INTO v_term_span, v_term_campus
      FROM academic.term trm
     WHERE trm.term_id = NEW.term_id;
    IF NOT v_term_span @> NEW.exam_window THEN
        RAISE EXCEPTION 'exam window % lies outside the term %', NEW.exam_window, v_term_span
            USING ERRCODE = 'check_violation';
    END IF;
    IF v_term_campus IS NOT NULL AND v_term_campus <> NEW.campus_id THEN
        RAISE EXCEPTION 'term % belongs to another campus', NEW.term_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'published' THEN
            RAISE EXCEPTION 'an exam is published from marks_entry, never created as published'
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF OLD.status IN ('published', 'cancelled') THEN
            RAISE EXCEPTION 'exam % is % and cannot change status', NEW.exam_id, OLD.status
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
        IF NEW.status = 'published' THEN
            IF OLD.status <> 'marks_entry' THEN
                RAISE EXCEPTION 'only an exam in marks_entry can be published (exam % is %)', NEW.exam_id, OLD.status
                    USING ERRCODE = 'object_not_in_prerequisite_state';
            END IF;
            SELECT count(*) INTO v_pending
              FROM exam.exam_schedule sch
             WHERE sch.exam_id = NEW.exam_id
               AND sch.status <> 'cancelled'
               AND sch.marks_status NOT IN ('submitted', 'verified');
            IF v_pending > 0 THEN
                RAISE EXCEPTION '% mark sheet(s) of exam % are not submitted yet', v_pending, NEW.exam_id
                    USING ERRCODE = 'object_not_in_prerequisite_state',
                          HINT = 'Every non-cancelled sitting must be submitted or verified before publication.';
            END IF;
            NEW.published_at := coalesce(NEW.published_at, now());
            NEW.published_by_user_id := coalesce(NEW.published_by_user_id, core.fn_current_user_id());
        END IF;
    ELSIF OLD.status = 'published' AND (NEW.start_date, NEW.end_date, NEW.assessment_type_code, NEW.term_id)
                                IS DISTINCT FROM (OLD.start_date, OLD.end_date, OLD.assessment_type_code, OLD.term_id) THEN
        RAISE EXCEPTION 'published exam % cannot be rescheduled or re-typed', NEW.exam_id
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION exam.tg_exam_check () IS 'BEFORE INSERT/UPDATE on exam: window inside the term and the term on the same campus (422); published and cancelled are final; publishing needs status marks_entry and every non-cancelled sitting submitted or verified (409); stamps published_at and published_by_user_id.';

CREATE TRIGGER trg_exam_check
    BEFORE INSERT OR UPDATE ON exam.exam
    FOR EACH ROW EXECUTE FUNCTION exam.tg_exam_check();

-- -----------------------------------------------------------------------------
-- Rule: sitting matches its exam (campus, year, window); mark-sheet stamps
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.tg_exam_schedule_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_exam   exam.exam%ROWTYPE;
    v_ofr    academic.course_offering%ROWTYPE;
BEGIN
    SELECT * INTO v_exam FROM exam.exam exm WHERE exm.exam_id = NEW.exam_id;
    IF v_exam.status IN ('published', 'cancelled') THEN
        IF TG_OP = 'INSERT' OR (NEW.exam_date, NEW.start_time, NEW.end_time, NEW.max_marks, NEW.marks_status)
                                IS DISTINCT FROM (OLD.exam_date, OLD.start_time, OLD.end_time, OLD.max_marks, OLD.marks_status) THEN
            RAISE EXCEPTION 'exam % is % and its sittings are frozen', NEW.exam_id, v_exam.status
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
    END IF;

    SELECT * INTO v_ofr FROM academic.course_offering ofr WHERE ofr.course_offering_id = NEW.course_offering_id;
    IF v_ofr.campus_id <> v_exam.campus_id OR v_ofr.academic_year_id <> v_exam.academic_year_id
       OR (v_ofr.term_id IS NOT NULL AND v_ofr.term_id <> v_exam.term_id) THEN
        RAISE EXCEPTION 'offering % does not belong to the campus, year and term of exam %', NEW.course_offering_id, NEW.exam_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.status <> 'postponed' AND NOT v_exam.exam_window @> NEW.exam_date THEN
        RAISE EXCEPTION 'sitting date % is outside the exam window %', NEW.exam_date, v_exam.exam_window
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.marks_status IS DISTINCT FROM OLD.marks_status THEN
        IF OLD.marks_status = 'verified' THEN
            RAISE EXCEPTION 'mark sheet of sitting % is verified and read-only', NEW.exam_schedule_id
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
        IF NEW.marks_status IN ('submitted', 'verified') THEN
            NEW.marks_submitted_at := coalesce(NEW.marks_submitted_at, now());
        ELSE
            NEW.marks_submitted_at := NULL;
        END IF;
        IF NEW.marks_status = 'verified' THEN
            NEW.marks_verified_at := coalesce(NEW.marks_verified_at, now());
            NEW.marks_verified_by_user_id := coalesce(NEW.marks_verified_by_user_id, core.fn_current_user_id());
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION exam.tg_exam_schedule_check () IS 'BEFORE INSERT/UPDATE on exam_schedule: sittings of a published or cancelled exam are frozen (409); the offering must belong to the exam''s campus, year and term and the date must fall in the exam window unless postponed (422); a verified sheet cannot move back (409); stamps marks_submitted_at and the verifier.';

CREATE TRIGGER trg_exam_schedule_check
    BEFORE INSERT OR UPDATE ON exam.exam_schedule
    FOR EACH ROW EXECUTE FUNCTION exam.tg_exam_schedule_check();

-- -----------------------------------------------------------------------------
-- Cross-row rule: marks ≤ max marks, roster, locks, moderation, derived grade
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.tg_student_mark_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_max          numeric;
    v_sch_status   exam.schedule_status;
    v_marks_status exam.marks_status;
    v_exam_status  exam.exam_status;
    v_offering_id  uuid;
    v_section_id   uuid;
    v_scheme_id    uuid;
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'marks are never deleted; mark the student absent or exempt instead'
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;

    SELECT sch.max_marks, sch.status, sch.marks_status, exm.status,
           ofr.course_offering_id, ofr.section_id, exam.fn_offering_grading_scheme(ofr.course_offering_id, NEW.student_id)
      INTO v_max, v_sch_status, v_marks_status, v_exam_status, v_offering_id, v_section_id, v_scheme_id
      FROM exam.exam_schedule sch
      JOIN exam.exam exm ON exm.exam_id = sch.exam_id
      JOIN academic.course_offering ofr ON ofr.course_offering_id = sch.course_offering_id
     WHERE sch.exam_schedule_id = NEW.exam_schedule_id;

    IF v_exam_status IN ('published', 'cancelled') OR v_sch_status = 'cancelled' OR v_marks_status = 'verified' THEN
        RAISE EXCEPTION 'marks of sitting % are locked (exam %, sitting %, sheet %)',
                        NEW.exam_schedule_id, v_exam_status, v_sch_status, v_marks_status
            USING ERRCODE = 'object_not_in_prerequisite_state',
                  HINT = 'Request a re-evaluation; the registrar reopens the result as under_review.';
    END IF;

    IF NEW.marks_obtained > v_max THEN
        RAISE EXCEPTION 'marks % exceed the maximum % of sitting %', NEW.marks_obtained, v_max, NEW.exam_schedule_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'INSERT' OR NEW.student_id <> OLD.student_id THEN
        IF v_section_id IS NOT NULL AND NOT EXISTS (
               SELECT 1 FROM sis.student_enrollment enr
                WHERE enr.student_id = NEW.student_id
                  AND enr.section_id = v_section_id
                  AND enr.status = 'enrolled') THEN
            RAISE EXCEPTION 'student % is not enrolled in the section of offering %', NEW.student_id, v_offering_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_section_id IS NULL AND NOT EXISTS (
               SELECT 1 FROM sis.course_registration reg
                WHERE reg.student_id = NEW.student_id
                  AND reg.course_offering_id = v_offering_id
                  AND reg.status IN ('registered', 'completed')) THEN
            RAISE EXCEPTION 'student % is not registered for offering %', NEW.student_id, v_offering_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    IF TG_OP = 'UPDATE' AND v_marks_status = 'submitted'
       AND NEW.marks_obtained IS DISTINCT FROM OLD.marks_obtained THEN
        IF NEW.moderation_reason IS NULL OR NEW.moderation_reason IS NOT DISTINCT FROM OLD.moderation_reason THEN
            RAISE EXCEPTION 'a moderation reason is required to change marks on a submitted sheet'
                USING ERRCODE = 'check_violation';
        END IF;
        NEW.original_marks := coalesce(OLD.original_marks, OLD.marks_obtained);
        NEW.moderated_at := now();
    END IF;

    IF NEW.marks_obtained IS NULL THEN
        NEW.percentage := NULL;
        NEW.grade_label := NULL;
    ELSE
        NEW.percentage := round(100 * NEW.marks_obtained / v_max, 2);
        SELECT band.grade_label INTO NEW.grade_label
          FROM exam.fn_grade_band(v_scheme_id, NEW.percentage) band;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION exam.tg_student_mark_check () IS 'BEFORE INSERT/UPDATE/DELETE on student_mark: no deletes; locked when the exam is published or cancelled, the sitting cancelled or the sheet verified (409); marks ≤ max_marks and student on the roster (422); moderation reason after submission; derives percentage and grade_label.';

CREATE TRIGGER trg_student_mark_check
    BEFORE INSERT OR UPDATE OR DELETE ON exam.student_mark
    FOR EACH ROW EXECUTE FUNCTION exam.tg_student_mark_check();

CREATE FUNCTION exam.tg_student_mark_progress() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE exam.exam_schedule sch
       SET marks_status = 'in_progress'
     WHERE sch.exam_schedule_id = NEW.exam_schedule_id
       AND sch.marks_status = 'not_started';
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION exam.tg_student_mark_progress () IS 'AFTER INSERT on student_mark: the first mark moves the sitting''s sheet from not_started to in_progress.';

CREATE TRIGGER trg_student_mark_progress
    AFTER INSERT ON exam.student_mark
    FOR EACH ROW EXECUTE FUNCTION exam.tg_student_mark_progress();

-- -----------------------------------------------------------------------------
-- Weighted percentage of a student in an offering
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.fn_weighted_percentage(p_student_id uuid, p_course_offering_id uuid)
    RETURNS numeric
    LANGUAGE sql STABLE
AS $$
    WITH per_sitting AS (
        SELECT exm.assessment_type_code, mk.percentage,
               row_number() OVER (PARTITION BY exm.assessment_type_code ORDER BY mk.percentage DESC) AS rnk
          FROM exam.student_mark mk
          JOIN exam.exam_schedule sch ON sch.exam_schedule_id = mk.exam_schedule_id
          JOIN exam.exam exm ON exm.exam_id = sch.exam_id
         WHERE mk.student_id = p_student_id
           AND sch.course_offering_id = p_course_offering_id
           AND exm.status <> 'cancelled'
           AND sch.status <> 'cancelled'
           AND mk.percentage IS NOT NULL
    ), per_type AS (
        SELECT wgt.weight_pct, avg(ps.percentage) AS avg_pct
          FROM exam.assessment_weight wgt
          JOIN per_sitting ps ON ps.assessment_type_code = wgt.assessment_type_code
         WHERE wgt.course_offering_id = p_course_offering_id
           AND (wgt.best_of_count IS NULL OR ps.rnk <= wgt.best_of_count)
         GROUP BY wgt.assessment_type_code, wgt.weight_pct
    )
    SELECT round(sum(pt.weight_pct * pt.avg_pct) / nullif(sum(pt.weight_pct), 0), 2)
      FROM per_type pt;
$$;

COMMENT ON FUNCTION exam.fn_weighted_percentage (uuid, uuid) IS 'Weighted course percentage of a student: per assessment type the average of the (best N) sitting percentages, weighted by assessment_weight.weight_pct and re-normalised over the components that have marks so far. NULL without marks.';

-- -----------------------------------------------------------------------------
-- Rule: course result consistent with its offering; grade and credits derived
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.tg_course_result_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_ofr       academic.course_offering%ROWTYPE;
    v_credits   numeric;
    v_label     varchar;
    v_point     numeric;
    v_passing   boolean;
BEGIN
    SELECT * INTO v_ofr FROM academic.course_offering ofr WHERE ofr.course_offering_id = NEW.course_offering_id;
    IF v_ofr.term_id IS NOT NULL AND v_ofr.term_id <> NEW.term_id THEN
        RAISE EXCEPTION 'course result term % differs from the offering''s term %', NEW.term_id, v_ofr.term_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF TG_OP = 'INSERT' OR NEW.student_id <> OLD.student_id THEN
        IF v_ofr.section_id IS NOT NULL AND NOT EXISTS (
               SELECT 1 FROM sis.student_enrollment enr
                WHERE enr.student_id = NEW.student_id AND enr.section_id = v_ofr.section_id) THEN
            RAISE EXCEPTION 'student % was never enrolled in the section of offering %', NEW.student_id, NEW.course_offering_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_ofr.section_id IS NULL AND NOT EXISTS (
               SELECT 1 FROM sis.course_registration reg
                WHERE reg.student_id = NEW.student_id
                  AND reg.course_offering_id = NEW.course_offering_id
                  AND reg.status IN ('registered', 'completed')) THEN
            RAISE EXCEPTION 'student % is not registered for offering %', NEW.student_id, NEW.course_offering_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    IF NEW.credits_attempted IS NULL THEN
        SELECT crs.credits INTO v_credits FROM academic.course crs WHERE crs.course_id = v_ofr.course_id;
        NEW.credits_attempted := v_credits;
    END IF;
    IF NEW.percentage IS NOT NULL AND (NEW.letter_grade IS NULL OR NEW.grade_point IS NULL) THEN
        SELECT band.grade_label, band.grade_point, band.is_passing INTO v_label, v_point, v_passing
          FROM exam.fn_grade_band(exam.fn_offering_grading_scheme(NEW.course_offering_id, NEW.student_id), NEW.percentage) band;
        NEW.letter_grade := coalesce(NEW.letter_grade, v_label);
        NEW.grade_point := coalesce(NEW.grade_point, v_point);
        IF NEW.result IS NULL AND NEW.status <> 'provisional' THEN
            NEW.result := CASE WHEN v_passing THEN 'pass'::exam.result_status ELSE 'fail'::exam.result_status END;
        END IF;
    END IF;
    IF NEW.credits_earned IS NULL AND NEW.result IS NOT NULL THEN
        NEW.credits_earned := CASE WHEN NEW.result = 'pass' THEN NEW.credits_attempted ELSE 0 END;
    END IF;

    IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status <> 'published') THEN
        NEW.published_at := coalesce(NEW.published_at, now());
        NEW.published_by_user_id := coalesce(NEW.published_by_user_id, core.fn_current_user_id());
    ELSIF TG_OP = 'UPDATE' AND OLD.status = 'published' AND NEW.status = 'published'
          AND (NEW.percentage, NEW.letter_grade, NEW.grade_point, NEW.result)
              IS DISTINCT FROM (OLD.percentage, OLD.letter_grade, OLD.grade_point, OLD.result) THEN
        RAISE EXCEPTION 'published result % can only change through re-evaluation (status under_review)', NEW.course_result_id
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION exam.tg_course_result_check () IS 'BEFORE INSERT/UPDATE on course_result: term equals the offering''s term and the student was on its roster (422); defaults credits from the course, grade and grade point from the grading scheme band, result and credits earned; stamps publication; a published grade changes only via under_review (409).';

CREATE TRIGGER trg_course_result_check
    BEFORE INSERT OR UPDATE ON exam.course_result
    FOR EACH ROW EXECUTE FUNCTION exam.tg_course_result_check();

-- -----------------------------------------------------------------------------
-- GPA and CGPA (credit-weighted, published results only)
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.fn_term_gpa(p_student_id uuid, p_term_id uuid) RETURNS numeric
    LANGUAGE sql STABLE
AS $$
    SELECT round(sum(res.quality_points) / nullif(sum(res.credits_attempted), 0), 2)
      FROM exam.course_result res
     WHERE res.student_id = p_student_id
       AND res.term_id = p_term_id
       AND res.status = 'published'
       AND res.grade_point IS NOT NULL
       AND res.credits_attempted > 0;
$$;

COMMENT ON FUNCTION exam.fn_term_gpa (uuid, uuid) IS 'Term (semester) GPA: sum(grade_point × credits) ÷ sum(credits) over the student''s published, credit-bearing results of the term; NULL when there are none.';

CREATE FUNCTION exam.fn_student_cgpa(p_student_id uuid) RETURNS numeric
    LANGUAGE sql STABLE
AS $$
    SELECT round(sum(res.quality_points) / nullif(sum(res.credits_attempted), 0), 2)
      FROM exam.course_result res
     WHERE res.student_id = p_student_id
       AND res.status = 'published'
       AND res.grade_point IS NOT NULL
       AND res.credits_attempted > 0;
$$;

COMMENT ON FUNCTION exam.fn_student_cgpa (uuid) IS 'Cumulative GPA over all published, credit-bearing results of a student (e.g. Isabella Rossi 3.79, Jamal Brooks 3.00 after two semesters). Used by transcripts and partner placement eligibility.';

-- -----------------------------------------------------------------------------
-- Rule: published report cards are immutable; progress cards need a published exam
-- -----------------------------------------------------------------------------
CREATE FUNCTION exam.tg_report_card_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_exam_status exam.exam_status;
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'report cards are never deleted; withdraw the card instead'
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.status = 'withdrawn' AND NEW IS DISTINCT FROM OLD THEN
        RAISE EXCEPTION 'report card % is withdrawn and read-only', NEW.report_card_id
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.status = 'published' THEN
        IF NEW.status NOT IN ('published', 'withdrawn')
           OR (NEW.overall_percentage, NEW.overall_grade, NEW.gpa, NEW.class_rank, NEW.attendance_pct, NEW.file_id, NEW.term_id, NEW.exam_id)
              IS DISTINCT FROM
              (OLD.overall_percentage, OLD.overall_grade, OLD.gpa, OLD.class_rank, OLD.attendance_pct, OLD.file_id, OLD.term_id, OLD.exam_id) THEN
            RAISE EXCEPTION 'report card % is published; withdraw it and issue a corrected card', NEW.report_card_id
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
    END IF;
    IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status <> 'published') THEN
        IF NEW.exam_id IS NOT NULL THEN
            SELECT exm.status INTO v_exam_status FROM exam.exam exm WHERE exm.exam_id = NEW.exam_id;
            IF v_exam_status <> 'published' THEN
                RAISE EXCEPTION 'report card % cannot be published before exam % (status %)', NEW.report_card_id, NEW.exam_id, v_exam_status
                    USING ERRCODE = 'object_not_in_prerequisite_state';
            END IF;
        END IF;
        NEW.published_at := coalesce(NEW.published_at, now());
        NEW.published_by_user_id := coalesce(NEW.published_by_user_id, core.fn_current_user_id());
    END IF;
    IF NEW.status IN ('generated', 'published') THEN
        NEW.generated_at := coalesce(NEW.generated_at, now());
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION exam.tg_report_card_guard () IS 'BEFORE INSERT/UPDATE/DELETE on report_card: no deletes; withdrawn cards are read-only and a published card only accepts withdrawal or guardian acknowledgement (409); a progress card is published only after its exam (409); stamps generated_at, published_at and the publisher.';

CREATE TRIGGER trg_report_card_guard
    BEFORE INSERT OR UPDATE OR DELETE ON exam.report_card
    FOR EACH ROW EXECUTE FUNCTION exam.tg_report_card_guard();

CREATE FUNCTION exam.tg_report_card_remark_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_status exam.report_card_status;
BEGIN
    SELECT rpc.status INTO v_status
      FROM exam.report_card rpc
     WHERE rpc.report_card_id = CASE WHEN TG_OP = 'DELETE' THEN OLD.report_card_id ELSE NEW.report_card_id END;
    IF v_status IN ('published', 'withdrawn') THEN
        RAISE EXCEPTION 'remarks of a % report card are frozen', v_status
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION exam.tg_report_card_remark_guard () IS 'BEFORE INSERT/UPDATE/DELETE on report_card_remark: remarks are frozen once the card is published or withdrawn (409).';

CREATE TRIGGER trg_report_card_remark_guard
    BEFORE INSERT OR UPDATE OR DELETE ON exam.report_card_remark
    FOR EACH ROW EXECUTE FUNCTION exam.tg_report_card_remark_guard();

-- =============================================================================
-- 21 · lms — lesson plans, study material, assignments and submissions
-- Module doc: docs/modules/21-lms.md
-- Depends on: people (person), iam (app_user), docs (file), hr (staff),
--             academic (academic_year, term, course_offering, offering_instructor),
--             sis (student, student_enrollment, course_registration),
--             exam (assessment_type).
-- Workflow: teachers plan lessons per course offering (draft, submitted, approved
-- by the HOD, delivered), publish study material (files from docs.file or
-- links), and set assignments with a due date, maximum marks and a late policy.
-- Students on the offering's roster submit (late submissions are flagged and
-- penalised), teachers grade and return them. Graded assignment marks feed the
-- "assignment" component of the exam weighting scheme
-- (exam.assessment_weight). Submissions are never deleted.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs (shared: lms.material_type, lms.submission_status in
-- 02_types.sql)
-- -----------------------------------------------------------------------------
CREATE TYPE lms.lesson_plan_status AS ENUM ('draft', 'submitted', 'approved', 'delivered', 'cancelled');

COMMENT ON TYPE lms.lesson_plan_status IS 'Lesson plan workflow: draft, submitted for review, approved by the HOD (or class coordinator), delivered in class (with delivery notes) or cancelled (e.g. holiday, exam day).';

CREATE TYPE lms.assignment_status AS ENUM ('draft', 'published', 'closed', 'cancelled');

COMMENT ON TYPE lms.assignment_status IS 'Assignment workflow: draft (invisible to students), published (open for submissions), closed (no more submissions; grading may continue) or cancelled.';

CREATE TYPE lms.submission_mode AS ENUM ('file', 'text', 'file_or_text', 'offline');

COMMENT ON TYPE lms.submission_mode IS 'How students hand in an assignment: an uploaded file, inline text, either, or offline (on paper in class; the teacher records the grade).';

-- -----------------------------------------------------------------------------
-- lesson_plan — the plan of one lesson (or a block of periods) of an offering
-- -----------------------------------------------------------------------------
CREATE TABLE lms.lesson_plan (
    lesson_plan_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id),
    staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    planned_date date NOT NULL,
    period_count smallint NOT NULL DEFAULT 1,
    sequence_no smallint,
    unit_title text NOT NULL,
    topic text NOT NULL,
    learning_objectives text NOT NULL,
    teaching_methods text,
    resources text,
    homework text,
    assessment_notes text,
    status lms.lesson_plan_status NOT NULL DEFAULT 'draft',
    submitted_at timestamptz,
    reviewed_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    reviewed_at timestamptz,
    review_comment text,
    delivered_on date,
    delivery_notes text,
    cancelled_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_lesson_plan_offering_sequence UNIQUE (
        course_offering_id,
        sequence_no
    ),
    CONSTRAINT ck_lesson_plan_period_count CHECK (period_count BETWEEN 1 AND 8),
    CONSTRAINT ck_lesson_plan_sequence_no CHECK (sequence_no >= 1),
    CONSTRAINT ck_lesson_plan_submitted CHECK (
        status IN ('draft', 'cancelled')
        OR submitted_at IS NOT NULL
    ),
    CONSTRAINT ck_lesson_plan_reviewed CHECK (
        status NOT IN ('approved', 'delivered')
        OR (
            reviewed_by_user_id IS NOT NULL
            AND reviewed_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_lesson_plan_delivered CHECK (
        (status = 'delivered') = (delivered_on IS NOT NULL)
    ),
    CONSTRAINT ck_lesson_plan_cancelled CHECK (
        (status = 'cancelled') = (cancelled_reason IS NOT NULL)
    ),
    CONSTRAINT ck_lesson_plan_review_after_submit CHECK (reviewed_at >= submitted_at)
);

COMMENT ON TABLE lms.lesson_plan IS 'Plan of one lesson (or a block of consecutive periods) of a course offering: unit, topic, objectives, methods, resources and homework, with a review workflow (draft → submitted → approved → delivered). Only an instructor of the offering on the planned date may own the plan, and the date lies inside the offering''s term (trg_lesson_plan_check).';

COMMENT ON COLUMN lms.lesson_plan.staff_id IS 'Teacher who owns and delivers the plan; must be an instructor of the offering (academic.offering_instructor) valid on planned_date.';

COMMENT ON COLUMN lms.lesson_plan.sequence_no IS 'Position of the lesson in the offering''s scheme of work (1, 2, …); unique per offering.';

COMMENT ON COLUMN lms.lesson_plan.period_count IS 'Number of consecutive periods (or City slots) the lesson spans.';

COMMENT ON COLUMN lms.lesson_plan.reviewed_by_user_id IS 'HOD or coordinator who approved the plan (or sent it back to draft with review_comment).';

COMMENT ON COLUMN lms.lesson_plan.delivered_on IS 'Date the lesson was actually taught; may differ from planned_date.';

CREATE INDEX ix_lesson_plan_course_offering_date ON lms.lesson_plan (
    course_offering_id,
    planned_date
);

CREATE INDEX ix_lesson_plan_staff_id ON lms.lesson_plan (staff_id, planned_date);

CREATE INDEX ix_lesson_plan_reviewed_by_user_id ON lms.lesson_plan (reviewed_by_user_id)
WHERE
    reviewed_by_user_id IS NOT NULL;

CREATE INDEX ix_lesson_plan_pending_review ON lms.lesson_plan (submitted_at)
WHERE
    status = 'submitted';

-- -----------------------------------------------------------------------------
-- study_material — files and links shared with the students of an offering
-- -----------------------------------------------------------------------------
CREATE TABLE lms.study_material (
    study_material_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id),
    lesson_plan_id uuid REFERENCES lms.lesson_plan (lesson_plan_id),
    title text NOT NULL,
    description text,
    material_type lms.material_type NOT NULL,
    file_id uuid REFERENCES docs.file (file_id),
    external_url text,
    unit_title text,
    uploaded_by_user_id uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    is_published boolean NOT NULL DEFAULT false,
    published_at timestamptz,
    available_from date,
    available_until date,
    availability daterange GENERATED ALWAYS AS (
        daterange (
            available_from,
            available_until,
            '[]'
        )
    ) STORED,
    view_count integer NOT NULL DEFAULT 0,
    sort_order smallint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_study_material_source CHECK (
        num_nonnulls (file_id, external_url) = 1
    ),
    CONSTRAINT ck_study_material_link CHECK (
        material_type <> 'link'
        OR external_url IS NOT NULL
    ),
    CONSTRAINT ck_study_material_file_types CHECK (
        material_type NOT IN ('document', 'presentation')
        OR file_id IS NOT NULL
    ),
    CONSTRAINT ck_study_material_url CHECK (external_url ~ '^https?://'),
    CONSTRAINT ck_study_material_published CHECK (
        is_published = (published_at IS NOT NULL)
    ),
    CONSTRAINT ck_study_material_availability CHECK (
        available_until >= available_from
    ),
    CONSTRAINT ck_study_material_view_count CHECK (view_count >= 0)
);

COMMENT ON TABLE lms.study_material IS 'Learning resource shared with the students of a course offering: an uploaded file (docs.file: notes, slides, worksheets, recordings) or an external link, optionally tied to a lesson plan and limited to an availability window. Exactly one of file_id and external_url is set (ck_study_material_source).';

COMMENT ON COLUMN lms.study_material.material_type IS 'lms.material_type: document, presentation, video, audio, link or other. Documents and presentations need a file; links need external_url.';

COMMENT ON COLUMN lms.study_material.lesson_plan_id IS 'Lesson the material belongs to; must be a plan of the same offering (trg_study_material_check).';

COMMENT ON COLUMN lms.study_material.uploaded_by_user_id IS 'Account that uploaded or linked the material (teacher, HOD or librarian).';

COMMENT ON COLUMN lms.study_material.availability IS 'Generated: daterange(available_from, available_until, ''[]''); unbounded ends mean always visible once published.';

COMMENT ON COLUMN lms.study_material.view_count IS 'Number of student opens or downloads, maintained by the application.';

CREATE INDEX ix_study_material_course_offering_id ON lms.study_material (
    course_offering_id,
    sort_order
);

CREATE INDEX ix_study_material_lesson_plan_id ON lms.study_material (lesson_plan_id)
WHERE
    lesson_plan_id IS NOT NULL;

CREATE INDEX ix_study_material_file_id ON lms.study_material (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_study_material_uploaded_by_user_id ON lms.study_material (uploaded_by_user_id);

-- -----------------------------------------------------------------------------
-- assignment — homework or coursework set for an offering
-- -----------------------------------------------------------------------------
CREATE TABLE lms.assignment (
    assignment_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    course_offering_id uuid NOT NULL REFERENCES academic.course_offering (course_offering_id),
    created_by_staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    assessment_type_code core.code NOT NULL DEFAULT 'assignment' REFERENCES exam.assessment_type (assessment_type_code) ON UPDATE CASCADE,
    title text NOT NULL,
    instructions text NOT NULL,
    attachment_file_id uuid REFERENCES docs.file (file_id),
    submission_mode lms.submission_mode NOT NULL DEFAULT 'file',
    max_marks numeric(6, 2) NOT NULL,
    published_at timestamptz,
    due_at timestamptz NOT NULL,
    allow_late boolean NOT NULL DEFAULT false,
    late_until timestamptz,
    late_penalty_pct core.percentage NOT NULL DEFAULT 0,
    max_attempts smallint NOT NULL DEFAULT 1,
    is_group_work boolean NOT NULL DEFAULT false,
    status lms.assignment_status NOT NULL DEFAULT 'draft',
    closed_at timestamptz,
    cancelled_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_assignment_max_marks CHECK (
        max_marks > 0
        AND max_marks <= 1000
    ),
    CONSTRAINT ck_assignment_published CHECK (
        status = 'draft'
        OR status = 'cancelled'
        OR published_at IS NOT NULL
    ),
    CONSTRAINT ck_assignment_due_after_publish CHECK (due_at > published_at),
    CONSTRAINT ck_assignment_late_window CHECK (
        (
            allow_late
            AND late_until IS NOT NULL
            AND late_until > due_at
        )
        OR (
            NOT allow_late
            AND late_until IS NULL
        )
    ),
    CONSTRAINT ck_assignment_late_penalty CHECK (
        allow_late
        OR late_penalty_pct = 0
    ),
    CONSTRAINT ck_assignment_max_attempts CHECK (max_attempts BETWEEN 1 AND 5),
    CONSTRAINT ck_assignment_closed CHECK (
        (status = 'closed') = (closed_at IS NOT NULL)
    ),
    CONSTRAINT ck_assignment_cancelled CHECK (
        (status = 'cancelled') = (cancelled_reason IS NOT NULL)
    )
);

COMMENT ON TABLE lms.assignment IS 'Homework, take-home task or coursework set for a course offering: instructions (optional handout file), maximum marks, due date and late policy. Published assignments are visible to the offering''s roster; the due date lies inside the offering''s term and max_marks cannot change once a submission is graded (trg_assignment_check).';

COMMENT ON COLUMN lms.assignment.created_by_staff_id IS 'Teacher who set the assignment; must be an instructor of the offering.';

COMMENT ON COLUMN lms.assignment.assessment_type_code IS 'Weighting component the graded marks roll into (exam.assessment_weight): assignment by default, or project, lab_work, quiz.';

COMMENT ON COLUMN lms.assignment.attachment_file_id IS 'Optional handout or worksheet (docs.file), e.g. math7-fractions-worksheet.pdf.';

COMMENT ON COLUMN lms.assignment.late_until IS 'Hard deadline for late submissions when allow_late; submissions after it are rejected (409).';

COMMENT ON COLUMN lms.assignment.late_penalty_pct IS 'Percentage of the awarded marks deducted from a late submission (assignment_submission.penalty_marks).';

COMMENT ON COLUMN lms.assignment.max_attempts IS 'Number of submissions a student may make (resubmissions after resubmit_requested count as attempts).';

CREATE INDEX ix_assignment_course_offering_due ON lms.assignment (course_offering_id, due_at);

CREATE INDEX ix_assignment_created_by_staff_id ON lms.assignment (created_by_staff_id);

CREATE INDEX ix_assignment_assessment_type_code ON lms.assignment (assessment_type_code);

CREATE INDEX ix_assignment_attachment_file_id ON lms.assignment (attachment_file_id)
WHERE
    attachment_file_id IS NOT NULL;

CREATE INDEX ix_assignment_open_due ON lms.assignment (due_at)
WHERE
    status = 'published';

-- -----------------------------------------------------------------------------
-- assignment_submission — one attempt of a student at an assignment
-- -----------------------------------------------------------------------------
CREATE TABLE lms.assignment_submission (
    assignment_submission_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    assignment_id uuid NOT NULL REFERENCES lms.assignment (assignment_id),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    attempt_no smallint NOT NULL DEFAULT 1,
    submitted_at timestamptz NOT NULL DEFAULT now(),
    submission_text text,
    file_id uuid REFERENCES docs.file (file_id),
    is_late boolean NOT NULL DEFAULT false,
    status lms.submission_status NOT NULL DEFAULT 'submitted',
    marks_awarded numeric(6, 2),
    penalty_marks numeric(6, 2) NOT NULL DEFAULT 0,
    final_marks numeric(6, 2) GENERATED ALWAYS AS (
        greatest(
            marks_awarded - penalty_marks,
            0
        )
    ) STORED,
    feedback text,
    graded_by_staff_id uuid REFERENCES hr.staff (staff_id),
    graded_at timestamptz,
    returned_at timestamptz,
    resubmit_reason text,
    similarity_pct core.percentage,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_assignment_submission_attempt UNIQUE (
        assignment_id,
        student_id,
        attempt_no
    ),
    CONSTRAINT ck_assignment_submission_attempt_no CHECK (attempt_no BETWEEN 1 AND 5),
    CONSTRAINT ck_assignment_submission_content CHECK (
        num_nonnulls (submission_text, file_id) >= 1
    ),
    CONSTRAINT ck_assignment_submission_late CHECK (
        status <> 'late'
        OR is_late
    ),
    CONSTRAINT ck_assignment_submission_marks CHECK (marks_awarded >= 0),
    CONSTRAINT ck_assignment_submission_penalty CHECK (
        penalty_marks >= 0
        AND (
            penalty_marks = 0
            OR is_late
        )
    ),
    CONSTRAINT ck_assignment_submission_graded CHECK (
        (
            status IN ('graded', 'returned')
        ) = (
            marks_awarded IS NOT NULL
            AND graded_by_staff_id IS NOT NULL
            AND graded_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_assignment_submission_returned CHECK (
        (status = 'returned') = (returned_at IS NOT NULL)
    ),
    CONSTRAINT ck_assignment_submission_resubmit CHECK (
        (status = 'resubmit_requested') = (resubmit_reason IS NOT NULL)
    ),
    CONSTRAINT ck_assignment_submission_graded_after CHECK (graded_at >= submitted_at)
);

COMMENT ON TABLE lms.assignment_submission IS 'One attempt of a student at an assignment: text and/or file (docs.file), lateness, marks, penalty, feedback and the grading workflow (submitted or late → graded → returned, or resubmit_requested). Never deleted. trg_assignment_submission_check enforces the roster, the deadlines and attempt limit (409) and marks ≤ max_marks (422), and derives is_late and the late penalty.';

COMMENT ON COLUMN lms.assignment_submission.attempt_no IS 'Attempt number (1 = first submission); limited by assignment.max_attempts.';

COMMENT ON COLUMN lms.assignment_submission.is_late IS 'Set by the trigger when submitted_at is after assignment.due_at.';

COMMENT ON COLUMN lms.assignment_submission.penalty_marks IS 'Late penalty derived from assignment.late_penalty_pct × marks_awarded when the submission is late.';

COMMENT ON COLUMN lms.assignment_submission.final_marks IS 'Generated: marks_awarded − penalty_marks (never below 0); the value that rolls into the assignment component of the course result.';

COMMENT ON COLUMN lms.assignment_submission.similarity_pct IS 'Similarity score from the plagiarism checker, when one is configured.';

CREATE INDEX ix_assignment_submission_student_id ON lms.assignment_submission (student_id, submitted_at);

CREATE INDEX ix_assignment_submission_file_id ON lms.assignment_submission (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_assignment_submission_graded_by_staff_id ON lms.assignment_submission (graded_by_staff_id)
WHERE
    graded_by_staff_id IS NOT NULL;

CREATE INDEX ix_assignment_submission_to_grade ON lms.assignment_submission (assignment_id)
WHERE
    status IN ('submitted', 'late');

-- -----------------------------------------------------------------------------
-- Helpers: instructor check, offering span, local date, roster membership
-- -----------------------------------------------------------------------------
CREATE FUNCTION lms.fn_is_offering_instructor(p_course_offering_id uuid, p_staff_id uuid, p_on date)
    RETURNS boolean
    LANGUAGE sql STABLE
AS $$
    SELECT EXISTS (
        SELECT 1
          FROM academic.offering_instructor ins
         WHERE ins.course_offering_id = p_course_offering_id
           AND ins.staff_id = p_staff_id
           AND ins.validity @> p_on);
$$;

COMMENT ON FUNCTION lms.fn_is_offering_instructor (uuid, uuid, date) IS 'True when the staff member teaches the offering (any instructor role) on the given date.';

CREATE FUNCTION lms.fn_offering_span(p_course_offering_id uuid) RETURNS daterange
    LANGUAGE sql STABLE
AS $$
    SELECT coalesce(trm.span, yr.span)
      FROM academic.course_offering ofr
      JOIN academic.academic_year yr ON yr.academic_year_id = ofr.academic_year_id
      LEFT JOIN academic.term trm ON trm.term_id = ofr.term_id
     WHERE ofr.course_offering_id = p_course_offering_id;
$$;

COMMENT ON FUNCTION lms.fn_offering_span (uuid) IS 'Teaching period of an offering: its term''s span, or the academic year''s span for year-long offerings.';

CREATE FUNCTION lms.fn_offering_local_date(p_course_offering_id uuid, p_ts timestamptz) RETURNS date
    LANGUAGE sql STABLE
AS $$
    SELECT (p_ts AT TIME ZONE coalesce(cmp.timezone, org.timezone))::date
      FROM academic.course_offering ofr
      JOIN core.campus cmp ON cmp.campus_id = ofr.campus_id
     CROSS JOIN core.organization org
     WHERE ofr.course_offering_id = p_course_offering_id;
$$;

COMMENT ON FUNCTION lms.fn_offering_local_date (uuid, timestamptz) IS 'Calendar date of an instant in the timezone of the offering''s campus (or the organization), used to compare due dates with term spans.';

CREATE FUNCTION lms.fn_is_on_roster(p_course_offering_id uuid, p_student_id uuid) RETURNS boolean
    LANGUAGE sql STABLE
AS $$
    SELECT CASE
             WHEN ofr.section_id IS NOT NULL THEN EXISTS (
                 SELECT 1 FROM sis.student_enrollment enr
                  WHERE enr.student_id = p_student_id
                    AND enr.section_id = ofr.section_id
                    AND enr.status = 'enrolled')
             ELSE EXISTS (
                 SELECT 1 FROM sis.course_registration reg
                  WHERE reg.student_id = p_student_id
                    AND reg.course_offering_id = ofr.course_offering_id
                    AND reg.status IN ('registered', 'completed'))
           END
      FROM academic.course_offering ofr
     WHERE ofr.course_offering_id = p_course_offering_id;
$$;

COMMENT ON FUNCTION lms.fn_is_on_roster (uuid, uuid) IS 'True when the student belongs to the offering''s roster: enrolled in its section (K-12) or registered for it (higher-ed).';

-- -----------------------------------------------------------------------------
-- Rule: lesson plan owner teaches the offering; date in term; review workflow
-- -----------------------------------------------------------------------------
CREATE FUNCTION lms.tg_lesson_plan_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT lms.fn_offering_span(NEW.course_offering_id) @> NEW.planned_date THEN
        RAISE EXCEPTION 'planned date % is outside the teaching period of offering %', NEW.planned_date, NEW.course_offering_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF (TG_OP = 'INSERT' OR NEW.staff_id <> OLD.staff_id OR NEW.planned_date <> OLD.planned_date)
       AND NOT lms.fn_is_offering_instructor(NEW.course_offering_id, NEW.staff_id, NEW.planned_date) THEN
        RAISE EXCEPTION 'staff % does not teach offering % on %', NEW.staff_id, NEW.course_offering_id, NEW.planned_date
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
        IF OLD.status IN ('delivered', 'cancelled') THEN
            RAISE EXCEPTION 'lesson plan % is % and cannot change status', NEW.lesson_plan_id, OLD.status
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
        IF NEW.status = 'approved' AND OLD.status <> 'submitted' THEN
            RAISE EXCEPTION 'only a submitted lesson plan can be approved (plan % is %)', NEW.lesson_plan_id, OLD.status
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
        IF NEW.status = 'submitted' THEN
            NEW.submitted_at := now();
            NEW.reviewed_at := NULL;
            NEW.reviewed_by_user_id := NULL;
        ELSIF NEW.status = 'approved' THEN
            NEW.reviewed_at := coalesce(NEW.reviewed_at, now());
            NEW.reviewed_by_user_id := coalesce(NEW.reviewed_by_user_id, core.fn_current_user_id());
        ELSIF NEW.status = 'draft' AND OLD.status = 'submitted' AND NEW.review_comment IS NULL THEN
            RAISE EXCEPTION 'sending a lesson plan back to draft needs a review comment'
                USING ERRCODE = 'check_violation';
        END IF;
    ELSIF TG_OP = 'UPDATE' AND OLD.status IN ('approved', 'delivered')
          AND (NEW.topic, NEW.learning_objectives, NEW.planned_date) IS DISTINCT FROM (OLD.topic, OLD.learning_objectives, OLD.planned_date)
          AND NEW.status <> 'delivered' THEN
        RAISE EXCEPTION 'approved lesson plan % cannot be edited; resubmit it first', NEW.lesson_plan_id
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION lms.tg_lesson_plan_check () IS 'BEFORE INSERT/UPDATE on lesson_plan: planned date inside the offering''s term and owner an instructor of the offering on that date (422); approval only from submitted, delivered and cancelled are final, approved plans are not edited in place (409); a return to draft needs a review comment; stamps submission and review.';

CREATE TRIGGER trg_lesson_plan_check
    BEFORE INSERT OR UPDATE ON lms.lesson_plan
    FOR EACH ROW EXECUTE FUNCTION lms.tg_lesson_plan_check();

-- -----------------------------------------------------------------------------
-- Rule: material tied to a lesson of the same offering; publication stamp
-- -----------------------------------------------------------------------------
CREATE FUNCTION lms.tg_study_material_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.lesson_plan_id IS NOT NULL AND NOT EXISTS (
           SELECT 1 FROM lms.lesson_plan lpl
            WHERE lpl.lesson_plan_id = NEW.lesson_plan_id
              AND lpl.course_offering_id = NEW.course_offering_id) THEN
        RAISE EXCEPTION 'lesson plan % belongs to another offering', NEW.lesson_plan_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.is_published AND NEW.published_at IS NULL THEN
        NEW.published_at := now();
    ELSIF NOT NEW.is_published THEN
        NEW.published_at := NULL;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION lms.tg_study_material_check () IS 'BEFORE INSERT/UPDATE on study_material: the linked lesson plan belongs to the same offering (422); keeps published_at in step with is_published.';

CREATE TRIGGER trg_study_material_check
    BEFORE INSERT OR UPDATE ON lms.study_material
    FOR EACH ROW EXECUTE FUNCTION lms.tg_study_material_check();

-- -----------------------------------------------------------------------------
-- Rule: assignment setter, due date in term, workflow, frozen marks scale
-- -----------------------------------------------------------------------------
CREATE FUNCTION lms.tg_assignment_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_span daterange;
BEGIN
    v_span := lms.fn_offering_span(NEW.course_offering_id);
    IF NOT v_span @> lms.fn_offering_local_date(NEW.course_offering_id, NEW.due_at) THEN
        RAISE EXCEPTION 'due date % is outside the teaching period % of offering %', NEW.due_at, v_span, NEW.course_offering_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF (TG_OP = 'INSERT' OR NEW.created_by_staff_id <> OLD.created_by_staff_id)
       AND NOT lms.fn_is_offering_instructor(NEW.course_offering_id, NEW.created_by_staff_id,
                                             lms.fn_offering_local_date(NEW.course_offering_id, coalesce(NEW.published_at, NEW.due_at))) THEN
        RAISE EXCEPTION 'staff % does not teach offering %', NEW.created_by_staff_id, NEW.course_offering_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NEW.status IS DISTINCT FROM OLD.status THEN
            IF OLD.status = 'cancelled' OR (OLD.status = 'closed' AND NEW.status <> 'published') THEN
                RAISE EXCEPTION 'assignment % is % and cannot become %', NEW.assignment_id, OLD.status, NEW.status
                    USING ERRCODE = 'object_not_in_prerequisite_state';
            END IF;
            IF NEW.status = 'draft' AND EXISTS (
                   SELECT 1 FROM lms.assignment_submission sub WHERE sub.assignment_id = NEW.assignment_id) THEN
                RAISE EXCEPTION 'assignment % already has submissions and cannot return to draft', NEW.assignment_id
                    USING ERRCODE = 'object_not_in_prerequisite_state';
            END IF;
            IF NEW.status = 'published' THEN
                NEW.published_at := coalesce(NEW.published_at, now());
                NEW.closed_at := NULL;
            ELSIF NEW.status = 'closed' THEN
                NEW.closed_at := coalesce(NEW.closed_at, now());
            END IF;
        END IF;
        IF NEW.max_marks IS DISTINCT FROM OLD.max_marks AND EXISTS (
               SELECT 1 FROM lms.assignment_submission sub
                WHERE sub.assignment_id = NEW.assignment_id AND sub.marks_awarded IS NOT NULL) THEN
            RAISE EXCEPTION 'max marks of assignment % cannot change after grading has started', NEW.assignment_id
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
    ELSIF NEW.status = 'published' THEN
        NEW.published_at := coalesce(NEW.published_at, now());
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION lms.tg_assignment_check () IS 'BEFORE INSERT/UPDATE on assignment: due date inside the offering''s term and setter an instructor of the offering (422); cancelled is final, closed only reopens to published, no return to draft once submissions exist, max_marks frozen after grading starts (409); stamps published_at and closed_at.';

CREATE TRIGGER trg_assignment_check
    BEFORE INSERT OR UPDATE ON lms.assignment
    FOR EACH ROW EXECUTE FUNCTION lms.tg_assignment_check();

-- -----------------------------------------------------------------------------
-- Cross-row rule: roster, deadlines, attempts, lateness, marks ≤ max, grading
-- -----------------------------------------------------------------------------
CREATE FUNCTION lms.tg_assignment_submission_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_asg      lms.assignment%ROWTYPE;
    v_attempts integer;
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'assignment submissions are never deleted'
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;
    SELECT * INTO v_asg FROM lms.assignment asg WHERE asg.assignment_id = NEW.assignment_id;

    IF TG_OP = 'INSERT' THEN
        IF v_asg.status <> 'published' THEN
            RAISE EXCEPTION 'assignment % is % and does not accept submissions', NEW.assignment_id, v_asg.status
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
        IF NOT lms.fn_is_on_roster(v_asg.course_offering_id, NEW.student_id) THEN
            RAISE EXCEPTION 'student % is not on the roster of offering %', NEW.student_id, v_asg.course_offering_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.submitted_at < v_asg.published_at THEN
            RAISE EXCEPTION 'submission time % is before the assignment was published', NEW.submitted_at
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.submitted_at > v_asg.due_at
           AND (NOT v_asg.allow_late OR NEW.submitted_at > v_asg.late_until) THEN
            RAISE EXCEPTION 'the deadline of assignment % has passed', NEW.assignment_id
                USING ERRCODE = 'object_not_in_prerequisite_state',
                      HINT = 'Ask the teacher to extend late_until or record an offline grade.';
        END IF;
        SELECT count(*) INTO v_attempts
          FROM lms.assignment_submission sub
         WHERE sub.assignment_id = NEW.assignment_id AND sub.student_id = NEW.student_id;
        IF v_attempts >= v_asg.max_attempts THEN
            RAISE EXCEPTION 'student % has used all % attempt(s) of assignment %', NEW.student_id, v_asg.max_attempts, NEW.assignment_id
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
        IF v_attempts > 0 AND NOT EXISTS (
               SELECT 1 FROM lms.assignment_submission sub
                WHERE sub.assignment_id = NEW.assignment_id AND sub.student_id = NEW.student_id
                  AND sub.status = 'resubmit_requested') THEN
            RAISE EXCEPTION 'a new attempt needs a resubmission request from the teacher'
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;
        NEW.attempt_no := v_attempts + 1;
        NEW.is_late := NEW.submitted_at > v_asg.due_at;
        IF NEW.is_late AND NEW.status = 'submitted' THEN
            NEW.status := 'late';
        END IF;
    ELSIF (NEW.assignment_id, NEW.student_id, NEW.submitted_at, NEW.attempt_no)
          IS DISTINCT FROM (OLD.assignment_id, OLD.student_id, OLD.submitted_at, OLD.attempt_no) THEN
        RAISE EXCEPTION 'the student, assignment and time of a submission are fixed'
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;

    IF NEW.marks_awarded > v_asg.max_marks THEN
        RAISE EXCEPTION 'marks % exceed the maximum % of assignment %', NEW.marks_awarded, v_asg.max_marks, NEW.assignment_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.graded_by_staff_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR NEW.graded_by_staff_id IS DISTINCT FROM OLD.graded_by_staff_id)
       AND NOT lms.fn_is_offering_instructor(v_asg.course_offering_id, NEW.graded_by_staff_id,
                                             lms.fn_offering_local_date(v_asg.course_offering_id, coalesce(NEW.graded_at, now()))) THEN
        RAISE EXCEPTION 'staff % does not teach the offering of assignment %', NEW.graded_by_staff_id, NEW.assignment_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.marks_awarded IS NOT NULL AND NEW.is_late THEN
        NEW.penalty_marks := round(NEW.marks_awarded * v_asg.late_penalty_pct / 100, 2);
    ELSE
        NEW.penalty_marks := 0;
    END IF;
    IF NEW.status IN ('graded', 'returned') THEN
        NEW.graded_at := coalesce(NEW.graded_at, now());
    END IF;
    IF NEW.status = 'returned' THEN
        NEW.returned_at := coalesce(NEW.returned_at, now());
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION lms.tg_assignment_submission_check () IS 'BEFORE INSERT/UPDATE/DELETE on assignment_submission: no deletes; only published assignments accept work, after the deadline (or late_until) submissions are rejected, attempts are limited and a re-attempt needs resubmit_requested (409); student on the roster, marks ≤ max_marks and grader an instructor (422); numbers the attempt, flags lateness (status late) and derives the late penalty.';

CREATE TRIGGER trg_assignment_submission_check
    BEFORE INSERT OR UPDATE OR DELETE ON lms.assignment_submission
    FOR EACH ROW EXECUTE FUNCTION lms.tg_assignment_submission_check();

-- -----------------------------------------------------------------------------
-- Queries used by the student and teacher views
-- -----------------------------------------------------------------------------
CREATE FUNCTION lms.fn_student_assignments(p_student_id uuid, p_as_of timestamptz DEFAULT now())
    RETURNS TABLE (assignment_id uuid, course_offering_id uuid, title text, due_at timestamptz,
                   max_marks numeric, submission_status lms.submission_status, final_marks numeric,
                   is_overdue boolean)
    LANGUAGE sql STABLE
AS $$
    SELECT asg.assignment_id, asg.course_offering_id, asg.title, asg.due_at, asg.max_marks,
           lst.status, lst.final_marks,
           (lst.assignment_submission_id IS NULL AND p_as_of > coalesce(asg.late_until, asg.due_at)) AS is_overdue
      FROM lms.assignment asg
      LEFT JOIN LATERAL (
            SELECT sub.assignment_submission_id, sub.status, sub.final_marks
              FROM lms.assignment_submission sub
             WHERE sub.assignment_id = asg.assignment_id AND sub.student_id = p_student_id
             ORDER BY sub.attempt_no DESC
             LIMIT 1) lst ON true
     WHERE asg.status IN ('published', 'closed')
       AND lms.fn_is_on_roster(asg.course_offering_id, p_student_id)
     ORDER BY asg.due_at;
$$;

COMMENT ON FUNCTION lms.fn_student_assignments (uuid, timestamptz) IS 'Assignments visible to a student (published or closed, on the roster) with the latest attempt''s status and final marks, and whether the work is overdue (no submission after the last deadline). Backs the student and guardian "Assignments" views.';

CREATE FUNCTION lms.fn_assignment_progress(p_assignment_id uuid)
    RETURNS TABLE (roster_size integer, submitted integer, late integer, graded integer, pending_grading integer,
                   missing integer, average_final_marks numeric)
    LANGUAGE sql STABLE
AS $$
    WITH asg AS (
        SELECT * FROM lms.assignment WHERE assignment_id = p_assignment_id
    ), roster AS (
        SELECT enr.student_id
          FROM asg
          JOIN academic.course_offering ofr ON ofr.course_offering_id = asg.course_offering_id
          JOIN sis.student_enrollment enr ON enr.section_id = ofr.section_id AND enr.status = 'enrolled'
        UNION
        SELECT reg.student_id
          FROM asg
          JOIN sis.course_registration reg ON reg.course_offering_id = asg.course_offering_id
                                          AND reg.status IN ('registered', 'completed')
    ), latest AS (
        SELECT DISTINCT ON (sub.student_id) sub.student_id, sub.status, sub.is_late, sub.final_marks
          FROM lms.assignment_submission sub
         WHERE sub.assignment_id = p_assignment_id
         ORDER BY sub.student_id, sub.attempt_no DESC
    )
    SELECT (SELECT count(*) FROM roster)::integer,
           count(lt.student_id)::integer,
           count(*) FILTER (WHERE lt.is_late)::integer,
           count(*) FILTER (WHERE lt.status IN ('graded', 'returned'))::integer,
           count(*) FILTER (WHERE lt.status IN ('submitted', 'late'))::integer,
           ((SELECT count(*) FROM roster) - count(lt.student_id))::integer,
           round(avg(lt.final_marks), 2)
      FROM latest lt;
$$;

COMMENT ON FUNCTION lms.fn_assignment_progress (uuid) IS 'Teacher dashboard counts for one assignment: roster size, submitted, late, graded, awaiting grading, missing and the average final marks of graded work.';

-- =============================================================================
-- 22 · finance — fee heads, fee structures, concessions and scholarships,
--      invoices, payments, allocations, refunds, late-fee rules and expenses
-- Module doc: docs/modules/22-finance.md
-- Depends on: core (campus, vendor), people (person), iam (app_user), docs (file),
--             academic (academic_year, term, program, grade_level), sis (student).
-- Shared ENUMs (02_types.sql): finance.fee_frequency, finance.discount_kind,
--   finance.invoice_status, finance.payment_method, finance.payment_status,
--   finance.payment_purpose. Private ENUM below: finance.refund_status.
-- Money is core.amount (numeric(12,2) >= 0); currency is the organization setting.
-- Ledger rows (invoices, payments, allocations, refunds) are never deleted:
-- they are cancelled, reversed or compensated (docs/01-conventions.md §4).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Private ENUM
-- -----------------------------------------------------------------------------
CREATE TYPE finance.refund_status AS ENUM ('requested', 'approved', 'processed', 'rejected', 'cancelled');

COMMENT ON TYPE finance.refund_status IS 'Refund workflow: requested → approved → processed; requested or approved may end as rejected or cancelled.';

-- -----------------------------------------------------------------------------
-- fee_head — lookup: what a charge is for (tuition, lab, transport …)
-- -----------------------------------------------------------------------------
CREATE TABLE finance.fee_head (
    fee_head_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    is_refundable boolean NOT NULL DEFAULT true,
    gl_account_code varchar(20),
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_fee_head_name UNIQUE (name)
);

COMMENT ON TABLE finance.fee_head IS 'Lookup: fee heads (tuition, admission, exam, lab, library, transport, hostel, meal_plan, activity, late_fee …). The §12 codes are referenced by other modules.';

COMMENT ON COLUMN finance.fee_head.is_refundable IS 'False for heads that are never refunded once paid (e.g. admission); the refund screen warns on such lines.';

COMMENT ON COLUMN finance.fee_head.gl_account_code IS 'General-ledger income account the head posts to in the external accounting system.';

-- -----------------------------------------------------------------------------
-- concession_type — lookup: kinds of discount granted to students
-- -----------------------------------------------------------------------------
CREATE TABLE finance.concession_type (
    concession_type_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    default_discount_kind finance.discount_kind NOT NULL DEFAULT 'percent',
    default_discount_value numeric(12, 2) NOT NULL DEFAULT 0,
    requires_document boolean NOT NULL DEFAULT false,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_concession_type_name UNIQUE (name),
    CONSTRAINT ck_concession_type_default_value CHECK (
        default_discount_value >= 0
        AND (
            default_discount_kind <> 'percent'
            OR default_discount_value <= 100
        )
    )
);

COMMENT ON TABLE finance.concession_type IS 'Lookup: concession categories (sibling, staff child, merit, need-based, sports, early bird) with the default discount proposed on a new student_concession.';

COMMENT ON COLUMN finance.concession_type.default_discount_value IS 'Default discount: a percentage (0–100) when default_discount_kind = percent, else a fixed amount.';

COMMENT ON COLUMN finance.concession_type.requires_document IS 'True when a supporting document (income proof, staff id …) must be attached before approval.';

-- -----------------------------------------------------------------------------
-- expense_category — lookup: what money is spent on
-- -----------------------------------------------------------------------------
CREATE TABLE finance.expense_category (
    expense_category_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    gl_account_code varchar(20),
    approval_limit_amount core.amount,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_expense_category_name UNIQUE (name)
);

COMMENT ON TABLE finance.expense_category IS 'Lookup: expense categories (stationery, utilities, maintenance, IT equipment, library books …) mapped to general-ledger expense accounts.';

COMMENT ON COLUMN finance.expense_category.approval_limit_amount IS 'Expenses above this total need org-level approval (org_admin) instead of the principal; NULL = no limit.';

-- -----------------------------------------------------------------------------
-- fee_structure — the fee schedule of a program/grade for one year and campus
-- -----------------------------------------------------------------------------
CREATE TABLE finance.fee_structure (
    fee_structure_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    program_id uuid NOT NULL REFERENCES academic.program (program_id),
    grade_level_id uuid,
    code varchar(30) NOT NULL,
    name text NOT NULL,
    description text,
    status varchar(12) NOT NULL DEFAULT 'draft',
    published_at timestamptz,
    published_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT fk_fee_structure_grade_level FOREIGN KEY (grade_level_id, program_id) REFERENCES academic.grade_level (grade_level_id, program_id),
    CONSTRAINT uq_fee_structure_code UNIQUE (academic_year_id, code),
    CONSTRAINT ck_fee_structure_status CHECK (
        status IN (
            'draft',
            'published',
            'archived'
        )
    ),
    CONSTRAINT ck_fee_structure_published CHECK (
        status = 'draft'
        OR (
            published_at IS NOT NULL
            AND published_by_user_id IS NOT NULL
        )
    )
);

COMMENT ON TABLE finance.fee_structure IS 'Fee schedule for one academic year, campus and program, optionally narrowed to one grade level. Items carry the amounts, installments the due dates. Invoices are generated from published structures only.';

COMMENT ON COLUMN finance.fee_structure.grade_level_id IS 'Grade level the schedule applies to; NULL = every grade level of the program. Must belong to program_id (composite FK fk_fee_structure_grade_level, §7.8).';

COMMENT ON COLUMN finance.fee_structure.code IS 'Short code unique within the year, e.g. GWN-G7-2026.';

COMMENT ON COLUMN finance.fee_structure.status IS 'draft (editable) → published (used for invoicing; items frozen) → archived (kept for history).';

CREATE UNIQUE INDEX uix_fee_structure_scope_published ON finance.fee_structure (
    academic_year_id,
    campus_id,
    program_id,
    grade_level_id
) NULLS NOT DISTINCT
WHERE
    status = 'published';

CREATE INDEX ix_fee_structure_campus_id ON finance.fee_structure (campus_id);

CREATE INDEX ix_fee_structure_program_id ON finance.fee_structure (program_id);

CREATE INDEX ix_fee_structure_grade_level_id ON finance.fee_structure (grade_level_id)
WHERE
    grade_level_id IS NOT NULL;

CREATE INDEX ix_fee_structure_published_by_user_id ON finance.fee_structure (published_by_user_id)
WHERE
    published_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- fee_structure_item — one fee head of a structure with amount and frequency
-- -----------------------------------------------------------------------------
CREATE TABLE finance.fee_structure_item (
    fee_structure_item_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    fee_structure_id uuid NOT NULL REFERENCES finance.fee_structure (fee_structure_id) ON DELETE CASCADE,
    fee_head_code core.code NOT NULL REFERENCES finance.fee_head (fee_head_code) ON UPDATE CASCADE,
    amount core.amount NOT NULL,
    frequency finance.fee_frequency NOT NULL DEFAULT 'term',
    is_optional boolean NOT NULL DEFAULT false,
    sort_order smallint NOT NULL DEFAULT 0,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_fee_structure_item_head UNIQUE (
        fee_structure_id,
        fee_head_code
    ),
    CONSTRAINT ck_fee_structure_item_amount CHECK (amount > 0)
);

COMMENT ON TABLE finance.fee_structure_item IS 'Fee head line of a fee structure: amount charged per occurrence of its frequency (per term, per year, once …).';

COMMENT ON COLUMN finance.fee_structure_item.amount IS 'Amount per occurrence: a term item is billed on every term installment, an annual or one-time item on the first installment only.';

COMMENT ON COLUMN finance.fee_structure_item.is_optional IS 'Opt-in services (transport, hostel) billed only to students who subscribe to them.';

CREATE INDEX ix_fee_structure_item_fee_head_code ON finance.fee_structure_item (fee_head_code);

-- -----------------------------------------------------------------------------
-- fee_installment — due dates of a structure (one per term or semester)
-- -----------------------------------------------------------------------------
CREATE TABLE finance.fee_installment (
    fee_installment_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    fee_structure_id uuid NOT NULL REFERENCES finance.fee_structure (fee_structure_id) ON DELETE CASCADE,
    installment_no smallint NOT NULL,
    name text NOT NULL,
    term_id uuid REFERENCES academic.term (term_id),
    issue_on date NOT NULL,
    due_on date NOT NULL,
    amount core.amount NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_fee_installment_no UNIQUE (
        fee_structure_id,
        installment_no
    ),
    CONSTRAINT ck_fee_installment_no CHECK (
        installment_no BETWEEN 1 AND 12
    ),
    CONSTRAINT ck_fee_installment_dates CHECK (due_on >= issue_on)
);

COMMENT ON TABLE finance.fee_installment IS 'Installment of a fee structure: when invoices are issued and due, usually one per term or semester. Invoices reference the installment they bill.';

COMMENT ON COLUMN finance.fee_installment.term_id IS 'Term or semester the installment bills; NULL for installments not tied to a term (e.g. annual).';

COMMENT ON COLUMN finance.fee_installment.issue_on IS 'Date invoices for this installment are generated and sent to guardians.';

COMMENT ON COLUMN finance.fee_installment.amount IS 'Standard amount billed per student before concessions and optional services (informational; invoices carry the real lines).';

CREATE INDEX ix_fee_installment_term_id ON finance.fee_installment (term_id)
WHERE
    term_id IS NOT NULL;

CREATE INDEX ix_fee_installment_due_on ON finance.fee_installment (due_on);

-- -----------------------------------------------------------------------------
-- scholarship — funded award programs (internal or sponsored)
-- -----------------------------------------------------------------------------
CREATE TABLE finance.scholarship (
    scholarship_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    campus_id uuid REFERENCES core.campus (campus_id),
    code varchar(30) NOT NULL,
    name text NOT NULL,
    sponsor_name text,
    description text,
    discount_kind finance.discount_kind NOT NULL DEFAULT 'percent',
    discount_value numeric(12, 2) NOT NULL,
    max_amount core.amount,
    budget_amount core.amount,
    awarded_amount core.amount NOT NULL DEFAULT 0,
    max_awards smallint,
    eligibility_criteria text,
    application_deadline date,
    status varchar(12) NOT NULL DEFAULT 'draft',
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_scholarship_code UNIQUE (academic_year_id, code),
    CONSTRAINT ck_scholarship_status CHECK (
        status IN (
            'draft',
            'open',
            'closed',
            'cancelled'
        )
    ),
    CONSTRAINT ck_scholarship_discount_value CHECK (
        discount_value > 0
        AND (
            discount_kind <> 'percent'
            OR discount_value <= 100
        )
    ),
    CONSTRAINT ck_scholarship_max_awards CHECK (
        max_awards IS NULL
        OR max_awards > 0
    ),
    CONSTRAINT ck_scholarship_budget CHECK (
        budget_amount IS NULL
        OR awarded_amount <= budget_amount
    )
);

COMMENT ON TABLE finance.scholarship IS 'Scholarship program for one academic year: internal awards or awards funded by a sponsor (partner.sponsorship links to it). Students receive it through finance.student_concession.';

COMMENT ON COLUMN finance.scholarship.campus_id IS 'Campus whose students are eligible; NULL = all campuses.';

COMMENT ON COLUMN finance.scholarship.sponsor_name IS 'Display name of the funding body (the partner organization for sponsored awards).';

COMMENT ON COLUMN finance.scholarship.discount_value IS 'Percentage (0–100) of the targeted fee head when discount_kind = percent, else a fixed amount per student per year.';

COMMENT ON COLUMN finance.scholarship.max_amount IS 'Cap of the discount per student per academic year; NULL = uncapped.';

COMMENT ON COLUMN finance.scholarship.budget_amount IS 'Total budget of the program; awarded_amount may never exceed it (ck_scholarship_budget).';

COMMENT ON COLUMN finance.scholarship.awarded_amount IS 'Sum of the discounts already applied on invoice lines through approved concessions; maintained by trg_invoice_line_rollup.';

COMMENT ON COLUMN finance.scholarship.status IS 'draft → open (accepting awards) → closed; cancelled programs keep their history.';

CREATE INDEX ix_scholarship_campus_id ON finance.scholarship (campus_id)
WHERE
    campus_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- student_concession — a concession or scholarship granted to one student
-- -----------------------------------------------------------------------------
CREATE TABLE finance.student_concession (
    student_concession_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    concession_type_code core.code REFERENCES finance.concession_type (concession_type_code) ON UPDATE CASCADE,
    scholarship_id uuid REFERENCES finance.scholarship (scholarship_id),
    fee_head_code core.code REFERENCES finance.fee_head (fee_head_code) ON UPDATE CASCADE,
    discount_kind finance.discount_kind NOT NULL DEFAULT 'percent',
    discount_value numeric(12, 2) NOT NULL,
    max_amount core.amount,
    reason text NOT NULL,
    file_id uuid REFERENCES docs.file (file_id),
    status core.approval_status NOT NULL DEFAULT 'pending',
    requested_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    requested_at timestamptz NOT NULL DEFAULT now(),
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_at timestamptz,
    rejection_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_student_concession_source CHECK (
        num_nonnulls (
            concession_type_code,
            scholarship_id
        ) = 1
    ),
    CONSTRAINT ck_student_concession_value CHECK (
        discount_value > 0
        AND (
            discount_kind <> 'percent'
            OR discount_value <= 100
        )
    ),
    CONSTRAINT ck_student_concession_decision CHECK (
        (
            status = 'approved'
            AND approved_by_user_id IS NOT NULL
            AND approved_at IS NOT NULL
        )
        OR (
            status = 'rejected'
            AND approved_by_user_id IS NOT NULL
            AND approved_at IS NOT NULL
            AND rejection_reason IS NOT NULL
        )
        OR status IN ('pending', 'cancelled')
    ),
    CONSTRAINT ck_student_concession_four_eyes CHECK (
        approved_by_user_id IS NULL
        OR approved_by_user_id IS DISTINCT FROM requested_by_user_id
    )
);

COMMENT ON TABLE finance.student_concession IS 'Discount granted to one student for one academic year: either a concession type (sibling, staff child …) or a scholarship award (exactly one, ck_student_concession_source). Approved concessions are applied to invoice lines.';

COMMENT ON COLUMN finance.student_concession.fee_head_code IS 'Fee head the discount applies to; NULL = every head of the invoice.';

COMMENT ON COLUMN finance.student_concession.discount_value IS 'Percentage (0–100) when discount_kind = percent, else a fixed amount per academic year.';

COMMENT ON COLUMN finance.student_concession.max_amount IS 'Cap of the discount for the year (copied from the scholarship when awarded); NULL = uncapped.';

COMMENT ON COLUMN finance.student_concession.file_id IS 'Supporting document (income proof, staff id card, merit certificate).';

COMMENT ON COLUMN finance.student_concession.status IS 'pending → approved or rejected (by an approver other than the requester, ck_student_concession_four_eyes); cancelled when withdrawn.';

COMMENT ON COLUMN finance.student_concession.approved_by_user_id IS 'User who approved or rejected the request (principal or org_admin).';

CREATE UNIQUE INDEX uix_student_concession_active ON finance.student_concession (
    student_id,
    academic_year_id,
    concession_type_code,
    scholarship_id,
    fee_head_code
) NULLS NOT DISTINCT
WHERE
    status IN ('pending', 'approved');

CREATE INDEX ix_student_concession_academic_year_id ON finance.student_concession (academic_year_id);

CREATE INDEX ix_student_concession_concession_type_code ON finance.student_concession (concession_type_code)
WHERE
    concession_type_code IS NOT NULL;

CREATE INDEX ix_student_concession_scholarship_id ON finance.student_concession (scholarship_id)
WHERE
    scholarship_id IS NOT NULL;

CREATE INDEX ix_student_concession_fee_head_code ON finance.student_concession (fee_head_code)
WHERE
    fee_head_code IS NOT NULL;

CREATE INDEX ix_student_concession_file_id ON finance.student_concession (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_student_concession_requested_by_user_id ON finance.student_concession (requested_by_user_id)
WHERE
    requested_by_user_id IS NOT NULL;

CREATE INDEX ix_student_concession_approved_by_user_id ON finance.student_concession (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;

CREATE INDEX ix_student_concession_pending ON finance.student_concession (requested_at)
WHERE
    status = 'pending';

-- -----------------------------------------------------------------------------
-- invoice — a bill to one student; totals are rolled up from invoice_line
-- -----------------------------------------------------------------------------
CREATE TABLE finance.invoice (
    invoice_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    invoice_no varchar(30) NOT NULL,
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    fee_installment_id uuid REFERENCES finance.fee_installment (fee_installment_id),
    term_id uuid,
    invoice_date date NOT NULL,
    due_on date NOT NULL,
    status finance.invoice_status NOT NULL DEFAULT 'draft',
    subtotal_amount core.amount NOT NULL DEFAULT 0,
    discount_amount core.amount NOT NULL DEFAULT 0,
    total_amount core.amount NOT NULL DEFAULT 0,
    paid_amount core.amount NOT NULL DEFAULT 0,
    balance_amount numeric(12, 2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
    notes text,
    issued_at timestamptz,
    issued_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    cancelled_at timestamptz,
    cancelled_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    cancellation_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT fk_invoice_term FOREIGN KEY (term_id, academic_year_id) REFERENCES academic.term (term_id, academic_year_id),
    CONSTRAINT uq_invoice_invoice_no UNIQUE (invoice_no),
    CONSTRAINT ck_invoice_dates CHECK (due_on >= invoice_date),
    CONSTRAINT ck_invoice_totals CHECK (
        discount_amount <= subtotal_amount
        AND total_amount = subtotal_amount - discount_amount
    ),
    CONSTRAINT ck_invoice_paid_le_total CHECK (paid_amount <= total_amount),
    CONSTRAINT ck_invoice_status_amounts CHECK (
        CASE status
            WHEN 'paid' THEN paid_amount = total_amount
            AND total_amount > 0
            WHEN 'partially_paid' THEN paid_amount > 0
            AND paid_amount < total_amount
            WHEN 'issued' THEN paid_amount = 0
            WHEN 'overdue' THEN paid_amount = 0
            WHEN 'draft' THEN paid_amount = 0
            ELSE true
        END
    ),
    CONSTRAINT ck_invoice_issued CHECK (
        status = 'draft'
        OR issued_at IS NOT NULL
    ),
    CONSTRAINT ck_invoice_cancelled CHECK (
        status <> 'cancelled'
        OR (
            cancelled_at IS NOT NULL
            AND cancellation_reason IS NOT NULL
            AND paid_amount = 0
        )
    )
);

COMMENT ON TABLE finance.invoice IS 'Bill to one student for one academic year: generated from a fee installment or raised ad hoc (meal plan, field trip, library fine). Totals are kept equal to the sum of the lines by trg_invoice_line_rollup; paid_amount and status follow the payment allocations (trg_payment_allocation_rollup).';

COMMENT ON COLUMN finance.invoice.invoice_no IS 'Human invoice number, e.g. INV-GWN-2026-0001 (campus code + year + sequence).';

COMMENT ON COLUMN finance.invoice.fee_installment_id IS 'Installment this invoice bills; NULL for ad-hoc invoices. At most one live invoice per student and installment (uix_invoice_student_installment).';

COMMENT ON COLUMN finance.invoice.term_id IS 'Term or semester billed (copied from the installment, or set on ad-hoc term invoices such as meal plans); must belong to academic_year_id (composite FK fk_invoice_term, §7.8).';

COMMENT ON COLUMN finance.invoice.status IS 'draft → issued → partially_paid → paid, driven by allocations; issued becomes overdue after due_on (fn_mark_overdue_invoices); cancelled only while nothing is paid.';

COMMENT ON COLUMN finance.invoice.subtotal_amount IS 'Sum of invoice_line.gross_amount (rolled up by trigger).';

COMMENT ON COLUMN finance.invoice.discount_amount IS 'Sum of invoice_line.discount_amount: concessions and scholarships applied (rolled up by trigger).';

COMMENT ON COLUMN finance.invoice.total_amount IS 'Amount due = subtotal_amount − discount_amount = sum of invoice_line.net_amount.';

COMMENT ON COLUMN finance.invoice.paid_amount IS 'Active allocations to this invoice minus processed refunds linked to it (rolled up by trigger).';

COMMENT ON COLUMN finance.invoice.balance_amount IS 'Generated: total_amount − paid_amount; the outstanding amount used for aging.';

CREATE UNIQUE INDEX uix_invoice_student_installment ON finance.invoice (
    student_id,
    fee_installment_id
)
WHERE
    fee_installment_id IS NOT NULL
    AND status <> 'cancelled';

CREATE INDEX ix_invoice_academic_year_id ON finance.invoice (academic_year_id);

CREATE INDEX ix_invoice_campus_id_status ON finance.invoice (campus_id, status);

CREATE INDEX ix_invoice_fee_installment_id ON finance.invoice (fee_installment_id)
WHERE
    fee_installment_id IS NOT NULL;

CREATE INDEX ix_invoice_term_id ON finance.invoice (term_id)
WHERE
    term_id IS NOT NULL;

CREATE INDEX ix_invoice_issued_by_user_id ON finance.invoice (issued_by_user_id)
WHERE
    issued_by_user_id IS NOT NULL;

CREATE INDEX ix_invoice_cancelled_by_user_id ON finance.invoice (cancelled_by_user_id)
WHERE
    cancelled_by_user_id IS NOT NULL;

CREATE INDEX ix_invoice_open_due_on ON finance.invoice (due_on)
WHERE
    status IN (
        'issued',
        'partially_paid',
        'overdue'
    );

-- -----------------------------------------------------------------------------
-- invoice_line — one fee head charged on an invoice
-- -----------------------------------------------------------------------------
CREATE TABLE finance.invoice_line (
    invoice_line_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    invoice_id uuid NOT NULL REFERENCES finance.invoice (invoice_id) ON DELETE CASCADE,
    line_no smallint NOT NULL,
    fee_head_code core.code NOT NULL REFERENCES finance.fee_head (fee_head_code) ON UPDATE CASCADE,
    description text NOT NULL,
    quantity numeric(8, 2) NOT NULL DEFAULT 1,
    unit_amount core.amount NOT NULL,
    gross_amount numeric(12, 2) GENERATED ALWAYS AS (
        round(quantity * unit_amount, 2)
    ) STORED,
    discount_amount core.amount NOT NULL DEFAULT 0,
    net_amount numeric(12, 2) GENERATED ALWAYS AS (
        round(quantity * unit_amount, 2) - discount_amount
    ) STORED,
    student_concession_id uuid REFERENCES finance.student_concession (student_concession_id),
    fee_structure_item_id uuid REFERENCES finance.fee_structure_item (fee_structure_item_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_invoice_line_no UNIQUE (invoice_id, line_no),
    CONSTRAINT ck_invoice_line_quantity CHECK (quantity > 0),
    CONSTRAINT ck_invoice_line_discount CHECK (
        discount_amount <= round(quantity * unit_amount, 2)
    ),
    CONSTRAINT ck_invoice_line_concession CHECK (
        discount_amount = 0
        OR student_concession_id IS NOT NULL
    )
);

COMMENT ON TABLE finance.invoice_line IS 'Charge line of an invoice: one fee head with quantity, unit amount and the concession discount applied. Changing lines re-totals the invoice (trg_invoice_line_rollup); lines are frozen once money is allocated or the invoice is cancelled.';

COMMENT ON COLUMN finance.invoice_line.gross_amount IS 'Generated: round(quantity × unit_amount, 2).';

COMMENT ON COLUMN finance.invoice_line.discount_amount IS 'Discount from an approved student_concession (required when > 0, ck_invoice_line_concession).';

COMMENT ON COLUMN finance.invoice_line.net_amount IS 'Generated: gross amount − discount_amount; invoice.total_amount is the sum of these.';

COMMENT ON COLUMN finance.invoice_line.fee_structure_item_id IS 'Fee structure item the line was generated from; NULL for ad-hoc charges.';

CREATE INDEX ix_invoice_line_fee_head_code ON finance.invoice_line (fee_head_code);

CREATE INDEX ix_invoice_line_student_concession_id ON finance.invoice_line (student_concession_id)
WHERE
    student_concession_id IS NOT NULL;

CREATE INDEX ix_invoice_line_fee_structure_item_id ON finance.invoice_line (fee_structure_item_id)
WHERE
    fee_structure_item_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- payment — money received (fees, wallet top-ups, donations)
-- -----------------------------------------------------------------------------
CREATE TABLE finance.payment (
    payment_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    receipt_no varchar(30) NOT NULL,
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    payer_person_id uuid NOT NULL REFERENCES people.person (person_id),
    student_id uuid REFERENCES sis.student (student_id),
    purpose finance.payment_purpose NOT NULL DEFAULT 'fees',
    payment_method finance.payment_method NOT NULL,
    status finance.payment_status NOT NULL DEFAULT 'pending',
    amount core.amount NOT NULL,
    allocated_amount core.amount NOT NULL DEFAULT 0,
    refunded_amount core.amount NOT NULL DEFAULT 0,
    unallocated_amount numeric(12, 2) GENERATED ALWAYS AS (
        amount - allocated_amount - refunded_amount
    ) STORED,
    paid_at timestamptz,
    reference_no varchar(80),
    bank_name text,
    gateway_name varchar(40),
    received_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    receipt_file_id uuid REFERENCES docs.file (file_id),
    notes text,
    reversed_at timestamptz,
    reversal_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_payment_receipt_no UNIQUE (receipt_no),
    CONSTRAINT ck_payment_amount CHECK (amount > 0),
    CONSTRAINT ck_payment_balance CHECK (
        allocated_amount + refunded_amount <= amount
    ),
    CONSTRAINT ck_payment_purpose_allocation CHECK (
        purpose = 'fees'
        OR allocated_amount = 0
    ),
    CONSTRAINT ck_payment_wallet_method CHECK (
        payment_method <> 'wallet'
        OR purpose = 'fees'
    ),
    CONSTRAINT ck_payment_reference CHECK (
        payment_method IN ('cash', 'wallet')
        OR reference_no IS NOT NULL
    ),
    CONSTRAINT ck_payment_cash_receiver CHECK (
        payment_method <> 'cash'
        OR received_by_user_id IS NOT NULL
    ),
    CONSTRAINT ck_payment_paid_at CHECK (
        status NOT IN (
            'completed',
            'refunded',
            'reversed'
        )
        OR paid_at IS NOT NULL
    ),
    CONSTRAINT ck_payment_refunded CHECK (
        status <> 'refunded'
        OR refunded_amount = amount
    ),
    CONSTRAINT ck_payment_reversed CHECK (
        status <> 'reversed'
        OR (
            reversed_at IS NOT NULL
            AND reversal_reason IS NOT NULL
            AND allocated_amount = 0
        )
    )
);

COMMENT ON TABLE finance.payment IS 'Money received from a payer. purpose = fees: allocated to invoices (payment_allocation); wallet_top_up: credits canteen.wallet; donation: backs alumni.donation (never allocated). payment_method = wallet means an invoice paid from the canteen wallet.';

COMMENT ON COLUMN finance.payment.receipt_no IS 'Receipt number printed on the receipt, e.g. RCPT-GWN-2026-000101.';

COMMENT ON COLUMN finance.payment.payer_person_id IS 'Person who paid (guardian, adult student, alumnus, staff parent).';

COMMENT ON COLUMN finance.payment.student_id IS 'Beneficiary student: whose invoices a fee payment settles or whose canteen wallet a top-up credits; NULL for donations.';

COMMENT ON COLUMN finance.payment.purpose IS 'fees, wallet_top_up, donation or other; only fee payments may be allocated (ck_payment_purpose_allocation).';

COMMENT ON COLUMN finance.payment.status IS 'pending (gateway or cheque clearing) → completed; failed attempts stay as history; refunded when refunds equal the amount; reversed for bounced cheques or charge-backs.';

COMMENT ON COLUMN finance.payment.allocated_amount IS 'Sum of active payment_allocation amounts (rolled up by trigger).';

COMMENT ON COLUMN finance.payment.refunded_amount IS 'Sum of processed refunds (rolled up by trigger).';

COMMENT ON COLUMN finance.payment.unallocated_amount IS 'Generated: amount − allocated − refunded; credit still available to allocate or refund.';

COMMENT ON COLUMN finance.payment.paid_at IS 'When the money was received or the gateway confirmed it; required once completed.';

COMMENT ON COLUMN finance.payment.reference_no IS 'Gateway transaction id, card authorisation, bank transfer reference or cheque number; required for every non-cash method.';

COMMENT ON COLUMN finance.payment.received_by_user_id IS 'Cashier (accounts desk) who took the payment; required for cash, NULL for online payments.';

COMMENT ON COLUMN finance.payment.receipt_file_id IS 'Generated PDF receipt (docs.file).';

CREATE INDEX ix_payment_campus_id_paid_at ON finance.payment (campus_id, paid_at);

CREATE INDEX ix_payment_payer_person_id ON finance.payment (payer_person_id);

CREATE INDEX ix_payment_student_id ON finance.payment (student_id)
WHERE
    student_id IS NOT NULL;

CREATE INDEX ix_payment_received_by_user_id ON finance.payment (received_by_user_id)
WHERE
    received_by_user_id IS NOT NULL;

CREATE INDEX ix_payment_receipt_file_id ON finance.payment (receipt_file_id)
WHERE
    receipt_file_id IS NOT NULL;

CREATE INDEX ix_payment_purpose_status ON finance.payment (purpose, status);

-- -----------------------------------------------------------------------------
-- payment_allocation — how much of a payment settles which invoice
-- -----------------------------------------------------------------------------
CREATE TABLE finance.payment_allocation (
    payment_allocation_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    payment_id uuid NOT NULL REFERENCES finance.payment (payment_id),
    invoice_id uuid NOT NULL REFERENCES finance.invoice (invoice_id),
    amount core.amount NOT NULL,
    allocated_at timestamptz NOT NULL DEFAULT now(),
    allocated_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    reversed_at timestamptz,
    reversed_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    reversal_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_payment_allocation_amount CHECK (amount > 0),
    CONSTRAINT ck_payment_allocation_reversal CHECK (
        (
            reversed_at IS NULL
            AND reversed_by_user_id IS NULL
            AND reversal_reason IS NULL
        )
        OR (
            reversed_at IS NOT NULL
            AND reversal_reason IS NOT NULL
        )
    )
);

COMMENT ON TABLE finance.payment_allocation IS 'Allocation of part of a fee payment to an invoice. trg_payment_allocation_guard rejects allocations above the payment''s unallocated amount or the invoice balance (409 over-allocation); trg_payment_allocation_rollup keeps payment.allocated_amount, invoice.paid_amount and invoice.status in step. Allocations are reversed, never deleted.';

COMMENT ON COLUMN finance.payment_allocation.amount IS 'Amount of the payment applied to the invoice.';

COMMENT ON COLUMN finance.payment_allocation.reversed_at IS 'Set when the allocation is undone (wrong invoice, bounced cheque); reversed rows no longer count in the roll-ups.';

CREATE UNIQUE INDEX uix_payment_allocation_active ON finance.payment_allocation (payment_id, invoice_id)
WHERE
    reversed_at IS NULL;

CREATE INDEX ix_payment_allocation_payment_id ON finance.payment_allocation (payment_id);

CREATE INDEX ix_payment_allocation_invoice_id ON finance.payment_allocation (invoice_id);

CREATE INDEX ix_payment_allocation_allocated_by_user_id ON finance.payment_allocation (allocated_by_user_id)
WHERE
    allocated_by_user_id IS NOT NULL;

CREATE INDEX ix_payment_allocation_reversed_by_user_id ON finance.payment_allocation (reversed_by_user_id)
WHERE
    reversed_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- refund — money returned against a payment
-- -----------------------------------------------------------------------------
CREATE TABLE finance.refund (
    refund_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    refund_no varchar(30) NOT NULL,
    payment_id uuid NOT NULL REFERENCES finance.payment (payment_id),
    invoice_id uuid REFERENCES finance.invoice (invoice_id),
    amount core.amount NOT NULL,
    reason text NOT NULL,
    status finance.refund_status NOT NULL DEFAULT 'requested',
    refund_method finance.payment_method NOT NULL,
    reference_no varchar(80),
    requested_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    requested_at timestamptz NOT NULL DEFAULT now(),
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_at timestamptz,
    processed_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    processed_at timestamptz,
    rejection_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_refund_refund_no UNIQUE (refund_no),
    CONSTRAINT ck_refund_amount CHECK (amount > 0),
    CONSTRAINT ck_refund_method CHECK (refund_method <> 'wallet'),
    CONSTRAINT ck_refund_approved CHECK (
        status NOT IN ('approved', 'processed')
        OR (
            approved_by_user_id IS NOT NULL
            AND approved_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_refund_processed CHECK (
        status <> 'processed'
        OR (
            processed_by_user_id IS NOT NULL
            AND processed_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_refund_rejected CHECK (
        status <> 'rejected'
        OR rejection_reason IS NOT NULL
    ),
    CONSTRAINT ck_refund_four_eyes CHECK (
        approved_by_user_id IS NULL
        OR approved_by_user_id IS DISTINCT FROM requested_by_user_id
    )
);

COMMENT ON TABLE finance.refund IS 'Refund of (part of) a payment. Capped at the amount paid: the sum of live refunds of a payment never exceeds what is still refundable (trg_refund_guard). With invoice_id the refund reverses money allocated to that invoice; without it only unallocated credit can be refunded.';

COMMENT ON COLUMN finance.refund.invoice_id IS 'Invoice whose allocated money is returned (reduces invoice.paid_amount); NULL = refund of unallocated credit (overpayment, duplicate payment).';

COMMENT ON COLUMN finance.refund.status IS 'requested → approved (by someone other than the requester) → processed; rejected or cancelled end the request. Only processed refunds change balances.';

COMMENT ON COLUMN finance.refund.refund_method IS 'How the money goes back (original card or gateway, bank transfer, cheque, cash); never to the canteen wallet.';

COMMENT ON COLUMN finance.refund.reference_no IS 'Gateway refund id, transfer reference or cheque number of the refund.';

CREATE INDEX ix_refund_payment_id ON finance.refund (payment_id);

CREATE INDEX ix_refund_invoice_id ON finance.refund (invoice_id)
WHERE
    invoice_id IS NOT NULL;

CREATE INDEX ix_refund_requested_by_user_id ON finance.refund (requested_by_user_id)
WHERE
    requested_by_user_id IS NOT NULL;

CREATE INDEX ix_refund_approved_by_user_id ON finance.refund (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;

CREATE INDEX ix_refund_processed_by_user_id ON finance.refund (processed_by_user_id)
WHERE
    processed_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- late_fee_rule — penalty applied to invoices paid after the due date
-- -----------------------------------------------------------------------------
CREATE TABLE finance.late_fee_rule (
    late_fee_rule_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    fee_head_code core.code REFERENCES finance.fee_head (fee_head_code) ON UPDATE CASCADE,
    fee_head_scope varchar(40) GENERATED ALWAYS AS (coalesce(fee_head_code, '*')) STORED,
    name text NOT NULL,
    calc_method varchar(10) NOT NULL,
    grace_days smallint NOT NULL DEFAULT 0,
    amount core.amount,
    percent core.percentage,
    max_amount core.amount,
    valid_from date NOT NULL,
    valid_to date,
    validity daterange GENERATED ALWAYS AS (
        daterange (valid_from, valid_to, '[]')
    ) STORED,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_late_fee_rule_calc_method CHECK (
        calc_method IN ('fixed', 'per_day', 'percent')
    ),
    CONSTRAINT ck_late_fee_rule_value CHECK (
        (
            calc_method IN ('fixed', 'per_day')
            AND amount > 0
            AND percent IS NULL
        )
        OR (
            calc_method = 'percent'
            AND percent > 0
            AND amount IS NULL
        )
    ),
    CONSTRAINT ck_late_fee_rule_grace_days CHECK (grace_days BETWEEN 0 AND 90),
    CONSTRAINT ck_late_fee_rule_dates CHECK (
        valid_to IS NULL
        OR valid_to >= valid_from
    ),
    CONSTRAINT ex_late_fee_rule_overlap EXCLUDE USING gist (
        campus_id
        WITH
            =,
            fee_head_scope
        WITH
            =,
            validity
        WITH
            &&
    )
    WHERE (is_active)
);

COMMENT ON TABLE finance.late_fee_rule IS 'Late-payment penalty of a campus, for one fee head or for the whole invoice. The nightly job adds a late_fee line to invoices still unpaid grace_days after due_on. At most one active rule per campus and head at any date (ex_late_fee_rule_overlap).';

COMMENT ON COLUMN finance.late_fee_rule.fee_head_code IS 'Fee head whose balance is penalised; NULL = the whole invoice balance.';

COMMENT ON COLUMN finance.late_fee_rule.fee_head_scope IS 'Generated: fee_head_code or * for whole-invoice rules, so the exclusion constraint treats NULL heads as one scope.';

COMMENT ON COLUMN finance.late_fee_rule.calc_method IS 'fixed = one-off amount; per_day = amount per day late after the grace period; percent = percent of the outstanding balance.';

COMMENT ON COLUMN finance.late_fee_rule.grace_days IS 'Days after due_on before the penalty applies.';

COMMENT ON COLUMN finance.late_fee_rule.max_amount IS 'Cap of the penalty per invoice; NULL = uncapped.';

COMMENT ON COLUMN finance.late_fee_rule.validity IS 'Generated: [valid_from, valid_to] as a daterange (open-ended when valid_to is NULL).';

CREATE INDEX ix_late_fee_rule_fee_head_code ON finance.late_fee_rule (fee_head_code)
WHERE
    fee_head_code IS NOT NULL;

-- -----------------------------------------------------------------------------
-- expense — money spent by a campus, with approval workflow
-- -----------------------------------------------------------------------------
CREATE TABLE finance.expense (
    expense_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    expense_no varchar(30) NOT NULL,
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    expense_category_code core.code NOT NULL REFERENCES finance.expense_category (expense_category_code) ON UPDATE CASCADE,
    vendor_id uuid REFERENCES core.vendor (vendor_id),
    file_id uuid REFERENCES docs.file (file_id),
    description text NOT NULL,
    vendor_invoice_no varchar(40),
    expense_date date NOT NULL,
    amount core.amount NOT NULL,
    tax_amount core.amount NOT NULL DEFAULT 0,
    total_amount numeric(12, 2) GENERATED ALWAYS AS (amount + tax_amount) STORED,
    status core.approval_status NOT NULL DEFAULT 'pending',
    submitted_by_user_id uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    submitted_at timestamptz NOT NULL DEFAULT now(),
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_at timestamptz,
    rejection_reason text,
    payment_method finance.payment_method,
    paid_on date,
    payment_reference_no varchar(80),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_expense_expense_no UNIQUE (expense_no),
    CONSTRAINT uq_expense_vendor_invoice UNIQUE (vendor_id, vendor_invoice_no),
    CONSTRAINT ck_expense_amount CHECK (amount > 0),
    CONSTRAINT ck_expense_decision CHECK (
        (
            status IN ('approved', 'rejected')
            AND approved_by_user_id IS NOT NULL
            AND approved_at IS NOT NULL
        )
        OR status IN ('pending', 'cancelled')
    ),
    CONSTRAINT ck_expense_rejected CHECK (
        status <> 'rejected'
        OR rejection_reason IS NOT NULL
    ),
    CONSTRAINT ck_expense_four_eyes CHECK (
        approved_by_user_id IS NULL
        OR approved_by_user_id <> submitted_by_user_id
    ),
    CONSTRAINT ck_expense_paid CHECK (
        paid_on IS NULL
        OR (
            status = 'approved'
            AND payment_method IS NOT NULL
            AND payment_method <> 'wallet'
        )
    )
);

COMMENT ON TABLE finance.expense IS 'Expense of a campus (vendor bill, utility, reimbursement) with the scanned bill, an approval by someone other than the submitter (ck_expense_four_eyes) and payment details once paid.';

COMMENT ON COLUMN finance.expense.vendor_id IS 'Supplier (core.vendor); NULL for utilities or petty cash without a registered vendor.';

COMMENT ON COLUMN finance.expense.file_id IS 'Scanned vendor bill or receipt (docs.file).';

COMMENT ON COLUMN finance.expense.vendor_invoice_no IS 'Bill number on the vendor invoice; unique per vendor to stop double booking (uq_expense_vendor_invoice).';

COMMENT ON COLUMN finance.expense.amount IS 'Net amount before tax.';

COMMENT ON COLUMN finance.expense.total_amount IS 'Generated: amount + tax_amount.';

COMMENT ON COLUMN finance.expense.status IS 'pending → approved or rejected; above the category approval limit the approver must be an org_admin (trg_expense_approval_guard).';

COMMENT ON COLUMN finance.expense.paid_on IS 'Date the vendor was paid; only approved expenses can be paid (ck_expense_paid).';

CREATE INDEX ix_expense_campus_id_expense_date ON finance.expense (campus_id, expense_date);

CREATE INDEX ix_expense_expense_category_code ON finance.expense (expense_category_code);

CREATE INDEX ix_expense_file_id ON finance.expense (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_expense_submitted_by_user_id ON finance.expense (submitted_by_user_id);

CREATE INDEX ix_expense_approved_by_user_id ON finance.expense (approved_by_user_id)
WHERE
    approved_by_user_id IS NOT NULL;

CREATE INDEX ix_expense_pending ON finance.expense (campus_id, submitted_at)
WHERE
    status = 'pending';

-- =============================================================================
-- Business-rule functions and triggers
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Invoice status from amounts (shared by the roll-up triggers and the nightly job)
-- -----------------------------------------------------------------------------
CREATE FUNCTION finance.fn_invoice_status(p_current finance.invoice_status, p_total numeric,
                                          p_paid numeric, p_due date, p_as_of date DEFAULT current_date)
    RETURNS finance.invoice_status
    LANGUAGE sql
    IMMUTABLE
AS $$
    SELECT CASE
        WHEN p_current IN ('draft', 'cancelled') THEN p_current
        WHEN p_total > 0 AND p_paid >= p_total THEN 'paid'::finance.invoice_status
        WHEN p_paid > 0 THEN 'partially_paid'::finance.invoice_status
        WHEN p_due < p_as_of THEN 'overdue'::finance.invoice_status
        ELSE 'issued'::finance.invoice_status
    END;
$$;

COMMENT ON FUNCTION finance.fn_invoice_status (
    finance.invoice_status,
    numeric,
    numeric,
    date,
    date
) IS 'Derives the invoice status: issued → partially_paid → paid as money is allocated; unpaid invoices past due_on are overdue. Draft and cancelled are left alone.';

-- -----------------------------------------------------------------------------
-- Invoice totals equal the sum of their lines
-- -----------------------------------------------------------------------------
CREATE FUNCTION finance.tg_invoice_line_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_invoice_id uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.invoice_id ELSE NEW.invoice_id END;
    v_status     finance.invoice_status;
    v_paid       numeric;
BEGIN
    SELECT i.status, i.paid_amount INTO v_status, v_paid
      FROM finance.invoice i
     WHERE i.invoice_id = v_invoice_id
       FOR UPDATE;
    IF v_status = 'cancelled' OR v_paid > 0 THEN
        RAISE EXCEPTION 'invoice % is % with % paid: its lines are frozen', v_invoice_id, v_status, v_paid
            USING ERRCODE = 'check_violation', HINT = 'Raise a separate invoice or cancel and re-issue.';
    END IF;
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

COMMENT ON FUNCTION finance.tg_invoice_line_guard () IS 'BEFORE INSERT/UPDATE/DELETE on invoice_line: lines of a cancelled invoice or of an invoice with money allocated cannot change.';

CREATE TRIGGER trg_invoice_line_guard
    BEFORE INSERT OR UPDATE OR DELETE ON finance.invoice_line
    FOR EACH ROW EXECUTE FUNCTION finance.tg_invoice_line_guard();

CREATE FUNCTION finance.tg_invoice_line_rollup() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_invoice_id uuid;
BEGIN
    FOREACH v_invoice_id IN ARRAY ARRAY[
            CASE WHEN TG_OP <> 'INSERT' THEN OLD.invoice_id END,
            CASE WHEN TG_OP <> 'DELETE' THEN NEW.invoice_id END] LOOP
        CONTINUE WHEN v_invoice_id IS NULL;
        UPDATE finance.invoice i
           SET subtotal_amount = t.gross,
               discount_amount = t.discount,
               total_amount    = t.gross - t.discount,
               status          = finance.fn_invoice_status(i.status, t.gross - t.discount, i.paid_amount, i.due_on)
          FROM (SELECT coalesce(sum(l.gross_amount), 0)    AS gross,
                       coalesce(sum(l.discount_amount), 0) AS discount
                  FROM finance.invoice_line l
                 WHERE l.invoice_id = v_invoice_id) t
         WHERE i.invoice_id = v_invoice_id
           AND (i.subtotal_amount, i.discount_amount) IS DISTINCT FROM (t.gross, t.discount);
    END LOOP;
    -- Scholarship budgets follow the discounts applied through scholarship concessions.
    UPDATE finance.scholarship s
       SET awarded_amount = coalesce((
               SELECT sum(l.discount_amount)
                 FROM finance.invoice_line l
                 JOIN finance.student_concession sc ON sc.student_concession_id = l.student_concession_id
                 JOIN finance.invoice i ON i.invoice_id = l.invoice_id
                WHERE sc.scholarship_id = s.scholarship_id
                  AND i.status <> 'cancelled'), 0)
     WHERE s.scholarship_id IN (
               SELECT sc.scholarship_id
                 FROM finance.student_concession sc
                WHERE sc.student_concession_id IN (
                          CASE WHEN TG_OP <> 'INSERT' THEN OLD.student_concession_id END,
                          CASE WHEN TG_OP <> 'DELETE' THEN NEW.student_concession_id END)
                  AND sc.scholarship_id IS NOT NULL);
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION finance.tg_invoice_line_rollup () IS 'AFTER INSERT/UPDATE/DELETE on invoice_line: re-totals the invoice (subtotal, discount, total = sum of net lines) and the awarded_amount of affected scholarships.';

CREATE TRIGGER trg_invoice_line_rollup
    AFTER INSERT OR UPDATE OR DELETE ON finance.invoice_line
    FOR EACH ROW EXECUTE FUNCTION finance.tg_invoice_line_rollup();

-- -----------------------------------------------------------------------------
-- Concession discounts: only approved concessions of the invoiced student
-- -----------------------------------------------------------------------------
CREATE FUNCTION finance.tg_invoice_line_concession_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_ok boolean;
BEGIN
    IF NEW.student_concession_id IS NULL THEN
        RETURN NEW;
    END IF;
    SELECT sc.status = 'approved'
           AND sc.student_id = i.student_id
           AND sc.academic_year_id = i.academic_year_id
           AND (sc.fee_head_code IS NULL OR sc.fee_head_code = NEW.fee_head_code)
      INTO v_ok
      FROM finance.student_concession sc, finance.invoice i
     WHERE sc.student_concession_id = NEW.student_concession_id
       AND i.invoice_id = NEW.invoice_id;
    IF NOT coalesce(v_ok, false) THEN
        RAISE EXCEPTION 'concession % is not an approved concession of this student, year and fee head',
            NEW.student_concession_id USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION finance.tg_invoice_line_concession_check () IS 'BEFORE INSERT/UPDATE on invoice_line: a discount may only come from an approved concession of the same student, academic year and fee head.';

CREATE TRIGGER trg_invoice_line_concession_check
    BEFORE INSERT OR UPDATE OF student_concession_id, fee_head_code ON finance.invoice_line
    FOR EACH ROW EXECUTE FUNCTION finance.tg_invoice_line_concession_check();

-- -----------------------------------------------------------------------------
-- Allocation guard: never above the payment or the invoice balance
-- -----------------------------------------------------------------------------
CREATE FUNCTION finance.tg_payment_allocation_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    p          finance.payment%ROWTYPE;
    inv        finance.invoice%ROWTYPE;
    v_pay_used numeric;
    v_inv_used numeric;
BEGIN
    IF NEW.reversed_at IS NOT NULL THEN
        RETURN NEW;                                   -- reversing frees money, nothing to check
    END IF;
    -- Lock in a fixed order (payment, then invoice) to avoid deadlocks.
    SELECT * INTO p FROM finance.payment WHERE payment_id = NEW.payment_id FOR UPDATE;
    SELECT * INTO inv FROM finance.invoice WHERE invoice_id = NEW.invoice_id FOR UPDATE;
    IF p.status <> 'completed' OR p.purpose <> 'fees' THEN
        RAISE EXCEPTION 'payment % is % / % and cannot be allocated', p.payment_id, p.status, p.purpose
            USING ERRCODE = 'check_violation';
    END IF;
    IF inv.status IN ('draft', 'cancelled') THEN
        RAISE EXCEPTION 'invoice % is % and cannot receive payments', inv.invoice_no, inv.status
            USING ERRCODE = 'check_violation';
    END IF;
    IF p.student_id IS NOT NULL AND p.student_id <> inv.student_id THEN
        RAISE EXCEPTION 'payment % is for another student than invoice %', p.receipt_no, inv.invoice_no
            USING ERRCODE = 'check_violation';
    END IF;
    SELECT coalesce(sum(a.amount), 0) INTO v_pay_used
      FROM finance.payment_allocation a
     WHERE a.payment_id = NEW.payment_id AND a.reversed_at IS NULL
       AND a.payment_allocation_id <> NEW.payment_allocation_id;
    IF v_pay_used + p.refunded_amount + NEW.amount > p.amount THEN
        RAISE EXCEPTION 'over-allocation: % exceeds the % still available on payment %',
            NEW.amount, p.amount - p.refunded_amount - v_pay_used, p.receipt_no
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_payment_allocation_guard';
    END IF;
    SELECT coalesce(sum(a.amount), 0)
           - coalesce((SELECT sum(r.amount) FROM finance.refund r
                        WHERE r.invoice_id = NEW.invoice_id AND r.status = 'processed'), 0)
      INTO v_inv_used
      FROM finance.payment_allocation a
     WHERE a.invoice_id = NEW.invoice_id AND a.reversed_at IS NULL
       AND a.payment_allocation_id <> NEW.payment_allocation_id;
    IF v_inv_used + NEW.amount > inv.total_amount THEN
        RAISE EXCEPTION 'over-allocation: % exceeds the balance % of invoice %',
            NEW.amount, inv.total_amount - v_inv_used, inv.invoice_no
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_payment_allocation_guard';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION finance.tg_payment_allocation_guard () IS 'BEFORE INSERT/UPDATE on payment_allocation: only completed fee payments can be allocated, only to issued invoices of the same student, and never above the payment''s remaining amount or the invoice balance (API maps the error to 409).';

CREATE TRIGGER trg_payment_allocation_guard
    BEFORE INSERT OR UPDATE ON finance.payment_allocation
    FOR EACH ROW EXECUTE FUNCTION finance.tg_payment_allocation_guard();

-- -----------------------------------------------------------------------------
-- Roll-ups: payment.allocated/refunded, invoice.paid and invoice.status
-- -----------------------------------------------------------------------------
CREATE FUNCTION finance.fn_refresh_payment(p_payment_id uuid) RETURNS void
    LANGUAGE sql
AS $$
    UPDATE finance.payment p
       SET allocated_amount = t.allocated,
           refunded_amount  = t.refunded,
           status = CASE
                        WHEN p.status IN ('completed', 'refunded') AND t.refunded >= p.amount THEN 'refunded'::finance.payment_status
                        WHEN p.status = 'refunded' AND t.refunded < p.amount THEN 'completed'::finance.payment_status
                        ELSE p.status
                    END
      FROM (SELECT coalesce((SELECT sum(a.amount) FROM finance.payment_allocation a
                              WHERE a.payment_id = p_payment_id AND a.reversed_at IS NULL), 0) AS allocated,
                   coalesce((SELECT sum(r.amount) FROM finance.refund r
                              WHERE r.payment_id = p_payment_id AND r.status = 'processed'), 0) AS refunded) t
     WHERE p.payment_id = p_payment_id
       AND (p.allocated_amount, p.refunded_amount) IS DISTINCT FROM (t.allocated, t.refunded);
$$;

COMMENT ON FUNCTION finance.fn_refresh_payment (uuid) IS 'Recomputes allocated_amount and refunded_amount of a payment and flips it to refunded when fully refunded.';

CREATE FUNCTION finance.fn_refresh_invoice_paid(p_invoice_id uuid) RETURNS void
    LANGUAGE sql
AS $$
    UPDATE finance.invoice i
       SET paid_amount = t.paid,
           status      = finance.fn_invoice_status(i.status, i.total_amount, t.paid, i.due_on)
      FROM (SELECT coalesce((SELECT sum(a.amount) FROM finance.payment_allocation a
                              WHERE a.invoice_id = p_invoice_id AND a.reversed_at IS NULL), 0)
                 - coalesce((SELECT sum(r.amount) FROM finance.refund r
                              WHERE r.invoice_id = p_invoice_id AND r.status = 'processed'), 0) AS paid) t
     WHERE i.invoice_id = p_invoice_id
       AND (i.paid_amount IS DISTINCT FROM t.paid
            OR i.status IS DISTINCT FROM finance.fn_invoice_status(i.status, i.total_amount, t.paid, i.due_on));
$$;

COMMENT ON FUNCTION finance.fn_refresh_invoice_paid (uuid) IS 'Recomputes invoice.paid_amount (allocations − processed refunds) and moves the status issued → partially_paid → paid (or back).';

CREATE FUNCTION finance.tg_payment_allocation_rollup() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP <> 'INSERT' THEN
        PERFORM finance.fn_refresh_payment(OLD.payment_id);
        PERFORM finance.fn_refresh_invoice_paid(OLD.invoice_id);
    END IF;
    IF TG_OP <> 'DELETE' THEN
        PERFORM finance.fn_refresh_payment(NEW.payment_id);
        PERFORM finance.fn_refresh_invoice_paid(NEW.invoice_id);
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION finance.tg_payment_allocation_rollup () IS 'AFTER INSERT/UPDATE/DELETE on payment_allocation: refreshes payment.allocated_amount, invoice.paid_amount and invoice.status.';

CREATE TRIGGER trg_payment_allocation_rollup
    AFTER INSERT OR UPDATE OR DELETE ON finance.payment_allocation
    FOR EACH ROW EXECUTE FUNCTION finance.tg_payment_allocation_rollup();

-- -----------------------------------------------------------------------------
-- Refunds are capped at the amount paid
-- -----------------------------------------------------------------------------
CREATE FUNCTION finance.tg_refund_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    p              finance.payment%ROWTYPE;
    v_other        numeric;
    v_allocated    numeric;
    v_inv_refunded numeric;
BEGIN
    IF NEW.status IN ('rejected', 'cancelled') THEN
        RETURN NEW;
    END IF;
    SELECT * INTO p FROM finance.payment WHERE payment_id = NEW.payment_id FOR UPDATE;
    IF p.status NOT IN ('completed', 'refunded') THEN
        RAISE EXCEPTION 'payment % is % and cannot be refunded', p.receipt_no, p.status
            USING ERRCODE = 'check_violation';
    END IF;
    SELECT coalesce(sum(r.amount), 0) INTO v_other
      FROM finance.refund r
     WHERE r.payment_id = NEW.payment_id
       AND r.refund_id <> NEW.refund_id
       AND r.status IN ('requested', 'approved', 'processed');
    IF NEW.invoice_id IS NULL THEN
        -- only credit that is not allocated to any invoice
        IF v_other + NEW.amount > p.amount - p.allocated_amount THEN
            RAISE EXCEPTION 'refund % exceeds the unallocated credit % of payment %',
                NEW.amount, p.amount - p.allocated_amount - v_other, p.receipt_no
                USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_refund_guard';
        END IF;
    ELSE
        SELECT coalesce(sum(a.amount), 0) INTO v_allocated
          FROM finance.payment_allocation a
         WHERE a.payment_id = NEW.payment_id AND a.invoice_id = NEW.invoice_id AND a.reversed_at IS NULL;
        SELECT coalesce(sum(r.amount), 0) INTO v_inv_refunded
          FROM finance.refund r
         WHERE r.payment_id = NEW.payment_id AND r.invoice_id = NEW.invoice_id
           AND r.refund_id <> NEW.refund_id
           AND r.status IN ('requested', 'approved', 'processed');
        IF v_inv_refunded + NEW.amount > v_allocated OR v_other + NEW.amount > p.amount THEN
            RAISE EXCEPTION 'refund % exceeds the % paid on this invoice by payment %',
                NEW.amount, v_allocated - v_inv_refunded, p.receipt_no
                USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_refund_guard';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION finance.tg_refund_guard () IS 'BEFORE INSERT/UPDATE on refund: live refunds (requested, approved, processed) of a payment never exceed the amount paid; invoice-linked refunds are capped at what the payment allocated to that invoice, others at the unallocated credit.';

CREATE TRIGGER trg_refund_guard
    BEFORE INSERT OR UPDATE OF amount, status, invoice_id, payment_id ON finance.refund
    FOR EACH ROW EXECUTE FUNCTION finance.tg_refund_guard();

CREATE FUNCTION finance.tg_refund_rollup() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM finance.fn_refresh_payment(NEW.payment_id);
    IF NEW.invoice_id IS NOT NULL THEN
        PERFORM finance.fn_refresh_invoice_paid(NEW.invoice_id);
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.invoice_id IS DISTINCT FROM NEW.invoice_id AND OLD.invoice_id IS NOT NULL THEN
        PERFORM finance.fn_refresh_invoice_paid(OLD.invoice_id);
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION finance.tg_refund_rollup () IS 'AFTER INSERT/UPDATE on refund: processed refunds update payment.refunded_amount (and status refunded) and the paid_amount of the linked invoice.';

CREATE TRIGGER trg_refund_rollup
    AFTER INSERT OR UPDATE OF status, amount, invoice_id ON finance.refund
    FOR EACH ROW EXECUTE FUNCTION finance.tg_refund_rollup();

-- -----------------------------------------------------------------------------
-- Expenses above the category limit need an org-level approver
-- -----------------------------------------------------------------------------
CREATE FUNCTION finance.tg_expense_approval_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_limit numeric;
BEGIN
    IF NEW.status <> 'approved' OR (TG_OP = 'UPDATE' AND OLD.status = 'approved') THEN
        RETURN NEW;
    END IF;
    SELECT ec.approval_limit_amount INTO v_limit
      FROM finance.expense_category ec
     WHERE ec.expense_category_code = NEW.expense_category_code;
    IF v_limit IS NOT NULL AND NEW.amount + NEW.tax_amount > v_limit
       AND NOT EXISTS (SELECT 1
                         FROM iam.user_role ur
                        WHERE ur.app_user_id = NEW.approved_by_user_id
                          AND ur.role_code IN ('org_admin', 'super_admin')
                          AND ur.revoked_at IS NULL) THEN
        RAISE EXCEPTION 'expense % (%) is above the % approval limit of %: an org_admin must approve',
            NEW.expense_no, NEW.amount + NEW.tax_amount, v_limit, NEW.expense_category_code
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION finance.tg_expense_approval_guard () IS 'BEFORE INSERT/UPDATE on expense: approving an expense above expense_category.approval_limit_amount requires an approver holding org_admin or super_admin.';

CREATE TRIGGER trg_expense_approval_guard
    BEFORE INSERT OR UPDATE OF status, approved_by_user_id ON finance.expense
    FOR EACH ROW EXECUTE FUNCTION finance.tg_expense_approval_guard();

-- -----------------------------------------------------------------------------
-- Nightly job: issued invoices past their due date become overdue
-- -----------------------------------------------------------------------------
CREATE FUNCTION finance.fn_mark_overdue_invoices(p_as_of date DEFAULT current_date) RETURNS integer
    LANGUAGE sql
AS $$
    WITH changed AS (
        UPDATE finance.invoice i
           SET status = 'overdue'
         WHERE i.status = 'issued'
           AND i.due_on < p_as_of
           AND i.paid_amount = 0
        RETURNING 1)
    SELECT count(*)::integer FROM changed;
$$;

COMMENT ON FUNCTION finance.fn_mark_overdue_invoices (date) IS 'Nightly job: marks unpaid issued invoices whose due_on is before p_as_of as overdue; returns the number of invoices changed.';

-- =============================================================================
-- 23 · library — catalogue, copies, memberships, loans, reservations and fines
-- Module doc: docs/modules/23-library.md
-- Depends on: core (campus, room, vendor), people (person), iam (app_user),
--             finance (invoice, for fines billed to the student account).
-- Shared ENUMs (02_types.sql): library.copy_status, library.reservation_status.
-- A copy is never on two open loans (uix_loan_open_copy); copy status, the
-- reservation queue and overdue fines are maintained by the triggers below.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- book_category — lookup: subject classes of the catalogue
-- -----------------------------------------------------------------------------
CREATE TABLE library.book_category (
    book_category_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    dewey_class varchar(20),
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_book_category_name UNIQUE (name)
);

COMMENT ON TABLE library.book_category IS 'Lookup: subject categories of the catalogue (fiction, mathematics, science, computer science, reference …) used for browsing and shelf signage.';

COMMENT ON COLUMN library.book_category.dewey_class IS 'Dewey Decimal class or range the category maps to (e.g. 510 for mathematics, 000-099 for computer science).';

-- -----------------------------------------------------------------------------
-- book — catalogue record (title level; physical items are book_copy)
-- -----------------------------------------------------------------------------
CREATE TABLE library.book (
    book_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    book_category_code core.code NOT NULL REFERENCES library.book_category (book_category_code) ON UPDATE CASCADE,
    isbn varchar(13),
    title text NOT NULL,
    subtitle text,
    edition varchar(30),
    publisher text,
    published_year smallint,
    language_code varchar(8) NOT NULL DEFAULT 'en',
    page_count smallint,
    call_no varchar(40),
    summary text,
    is_reference_only boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT ck_book_isbn CHECK (
        isbn ~ '^([0-9]{9}[0-9X]|97[89][0-9]{10})$'
    ),
    CONSTRAINT ck_book_published_year CHECK (
        published_year BETWEEN 1450 AND 2100
    ),
    CONSTRAINT ck_book_page_count CHECK (page_count > 0),
    CONSTRAINT ck_book_language_code CHECK (
        language_code ~ '^[a-z]{2,3}(-[A-Z]{2})?$'
    )
);

COMMENT ON TABLE library.book IS 'Catalogue record of a title (one per ISBN or edition) shared by all campuses; the physical items on the shelves are library.book_copy rows. Soft-deleted when weeded from the catalogue.';

COMMENT ON COLUMN library.book.isbn IS 'ISBN-10 or ISBN-13 without hyphens; unique among live books (uix_book_isbn). NULL for old or locally produced material.';

COMMENT ON COLUMN library.book.language_code IS 'BCP-47 language of the text, e.g. en, es, hi, fr-CA.';

COMMENT ON COLUMN library.book.call_no IS 'Shelf call number (Dewey class + author cutter), e.g. 005.73 COR; printed on the spine label.';

COMMENT ON COLUMN library.book.is_reference_only IS 'True for reference works (dictionaries, atlases) that may be read in the library but never loaned (trg_loan_guard).';

COMMENT ON COLUMN library.book.deleted_at IS 'Soft delete; the catalogue search hides deleted titles while loans keep their history.';

CREATE UNIQUE INDEX uix_book_isbn ON library.book (isbn)
WHERE
    isbn IS NOT NULL
    AND deleted_at IS NULL;

CREATE INDEX ix_book_book_category_code ON library.book (book_category_code);

CREATE INDEX ix_book_title_trgm ON library.book USING gin (title gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- book_author — authors, editors and translators of a book, in display order
-- -----------------------------------------------------------------------------
CREATE TABLE library.book_author (
    book_author_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    book_id uuid NOT NULL REFERENCES library.book (book_id) ON DELETE CASCADE,
    author_name text NOT NULL,
    author_role varchar(12) NOT NULL DEFAULT 'author',
    sequence_no smallint NOT NULL DEFAULT 1,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_book_author_sequence UNIQUE (book_id, sequence_no),
    CONSTRAINT ck_book_author_role CHECK (
        author_role IN (
            'author',
            'editor',
            'translator',
            'illustrator'
        )
    ),
    CONSTRAINT ck_book_author_sequence CHECK (sequence_no BETWEEN 1 AND 50)
);

COMMENT ON TABLE library.book_author IS 'Contributor of a book (author, editor, translator, illustrator) in the order printed on the title page.';

COMMENT ON COLUMN library.book_author.author_name IS 'Name as printed, e.g. Thomas H. Cormen; searched with trigram matching.';

COMMENT ON COLUMN library.book_author.sequence_no IS 'Display order on the title page; 1 = main entry used for the call number cutter.';

CREATE INDEX ix_book_author_author_name_trgm ON library.book_author USING gin (author_name gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- book_copy — a physical item with accession number, barcode and status
-- -----------------------------------------------------------------------------
CREATE TABLE library.book_copy (
    book_copy_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    book_id uuid NOT NULL REFERENCES library.book (book_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    room_id uuid REFERENCES core.room (room_id),
    accession_no varchar(30) NOT NULL,
    barcode varchar(40) NOT NULL,
    shelf_location varchar(40),
    status library.copy_status NOT NULL DEFAULT 'available',
    is_loanable boolean NOT NULL DEFAULT true,
    acquired_on date NOT NULL,
    acquisition_source varchar(12) NOT NULL DEFAULT 'purchase',
    price_amount core.amount,
    vendor_id uuid REFERENCES core.vendor (vendor_id),
    condition_note text,
    withdrawn_on date,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_book_copy_accession_no UNIQUE (accession_no),
    CONSTRAINT uq_book_copy_barcode UNIQUE (barcode),
    CONSTRAINT ck_book_copy_acquisition_source CHECK (
        acquisition_source IN (
            'purchase',
            'donation',
            'transfer',
            'other'
        )
    ),
    CONSTRAINT ck_book_copy_vendor CHECK (
        vendor_id IS NULL
        OR acquisition_source = 'purchase'
    ),
    CONSTRAINT ck_book_copy_withdrawn CHECK (
        (status = 'withdrawn') = (withdrawn_on IS NOT NULL)
    ),
    CONSTRAINT ck_book_copy_withdrawn_date CHECK (
        withdrawn_on IS NULL
        OR withdrawn_on >= acquired_on
    )
);

COMMENT ON TABLE library.book_copy IS 'Physical copy of a book held by a campus library: accession number, barcode, shelf and circulation status. Status follows loans and reservations automatically (trg_loan_sync, trg_reservation_sync).';

COMMENT ON COLUMN library.book_copy.room_id IS 'Library room that shelves the copy (e.g. North Library); must be on the copy''s campus (trg_book_copy_room_campus).';

COMMENT ON COLUMN library.book_copy.accession_no IS 'Accession register number, unique across the group, e.g. GWN-L-000412.';

COMMENT ON COLUMN library.book_copy.barcode IS 'Barcode label scanned at the circulation desk.';

COMMENT ON COLUMN library.book_copy.status IS 'available → on_loan (open loan) → available; reserved = held on the shelf for the first member in the reservation queue; lost, damaged and withdrawn are set by the librarian.';

COMMENT ON COLUMN library.book_copy.is_loanable IS 'False for copies kept in the reading room only (e.g. the last copy of a set text).';

COMMENT ON COLUMN library.book_copy.price_amount IS 'Purchase price; charged as replacement cost when a loan is declared lost.';

COMMENT ON COLUMN library.book_copy.vendor_id IS 'Bookseller the copy was bought from (purchases only, ck_book_copy_vendor).';

COMMENT ON COLUMN library.book_copy.withdrawn_on IS 'Date the copy was withdrawn from stock; set exactly when status = withdrawn (ck_book_copy_withdrawn).';

CREATE INDEX ix_book_copy_book_id_status ON library.book_copy (book_id, status);

CREATE INDEX ix_book_copy_campus_id ON library.book_copy (campus_id);

CREATE INDEX ix_book_copy_room_id ON library.book_copy (room_id)
WHERE
    room_id IS NOT NULL;

CREATE INDEX ix_book_copy_vendor_id ON library.book_copy (vendor_id)
WHERE
    vendor_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- library_membership — a person's borrowing rights at one campus library
-- -----------------------------------------------------------------------------
CREATE TABLE library.library_membership (
    library_membership_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    membership_no varchar(30) NOT NULL,
    member_type varchar(10) NOT NULL,
    max_loans smallint NOT NULL DEFAULT 3,
    loan_period_days smallint NOT NULL DEFAULT 14,
    valid_from date NOT NULL,
    valid_to date,
    validity daterange GENERATED ALWAYS AS (
        daterange (valid_from, valid_to, '[]')
    ) STORED,
    status varchar(10) NOT NULL DEFAULT 'active',
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_library_membership_membership_no UNIQUE (membership_no),
    CONSTRAINT ck_library_membership_member_type CHECK (
        member_type IN (
            'student',
            'staff',
            'faculty',
            'alumnus',
            'guest'
        )
    ),
    CONSTRAINT ck_library_membership_status CHECK (
        status IN (
            'active',
            'suspended',
            'expired',
            'cancelled'
        )
    ),
    CONSTRAINT ck_library_membership_max_loans CHECK (max_loans BETWEEN 1 AND 20),
    CONSTRAINT ck_library_membership_loan_period CHECK (
        loan_period_days BETWEEN 1 AND 120
    ),
    CONSTRAINT ck_library_membership_dates CHECK (
        valid_to IS NULL
        OR valid_to >= valid_from
    ),
    CONSTRAINT ex_library_membership_overlap EXCLUDE USING gist (
        person_id
        WITH
            =,
            campus_id
        WITH
            =,
            validity
        WITH
            &&
    )
    WHERE (
            status IN ('active', 'suspended')
        )
);

COMMENT ON TABLE library.library_membership IS 'Borrowing rights of a person (student, staff, faculty, alumnus, guest) at one campus library, with loan limits. At most one live membership per person and campus at any date (ex_library_membership_overlap).';

COMMENT ON COLUMN library.library_membership.membership_no IS 'Library card number, e.g. LIB-N-0021.';

COMMENT ON COLUMN library.library_membership.member_type IS 'student, staff, faculty, alumnus or guest; drives the default max_loans and loan_period_days.';

COMMENT ON COLUMN library.library_membership.max_loans IS 'Maximum number of open loans at the same time (trg_loan_guard).';

COMMENT ON COLUMN library.library_membership.loan_period_days IS 'Days a copy may be kept; due_on defaults to the issue date plus this period.';

COMMENT ON COLUMN library.library_membership.validity IS 'Generated: [valid_from, valid_to] as a daterange (open-ended when valid_to is NULL).';

COMMENT ON COLUMN library.library_membership.status IS 'active; suspended (e.g. unpaid fines, no new loans); expired at the end of validity; cancelled when the person leaves.';

CREATE INDEX ix_library_membership_person_id ON library.library_membership (person_id);

CREATE INDEX ix_library_membership_campus_id ON library.library_membership (campus_id);

-- -----------------------------------------------------------------------------
-- loan — one copy issued to one member; fines are computed on return
-- -----------------------------------------------------------------------------
CREATE TABLE library.loan (
    loan_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    book_copy_id uuid NOT NULL REFERENCES library.book_copy (book_copy_id),
    library_membership_id uuid NOT NULL REFERENCES library.library_membership (library_membership_id),
    issued_at timestamptz NOT NULL DEFAULT now(),
    due_on date NOT NULL,
    returned_at timestamptz,
    status varchar(10) NOT NULL DEFAULT 'open',
    renewal_count smallint NOT NULL DEFAULT 0,
    fine_per_day_amount core.amount NOT NULL DEFAULT 0.25,
    fine_amount core.amount NOT NULL DEFAULT 0,
    fine_waived_amount core.amount NOT NULL DEFAULT 0,
    fine_invoice_id uuid REFERENCES finance.invoice (invoice_id),
    issued_by_user_id uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    received_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    return_condition varchar(10),
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_loan_status CHECK (
        (
            status = 'open'
            AND returned_at IS NULL
            AND received_by_user_id IS NULL
        )
        OR (
            status = 'returned'
            AND returned_at IS NOT NULL
            AND received_by_user_id IS NOT NULL
        )
        OR (
            status = 'lost'
            AND returned_at IS NULL
        )
    ),
    CONSTRAINT ck_loan_due CHECK (
        due_on >= (issued_at AT TIME ZONE 'UTC')::date
    ),
    CONSTRAINT ck_loan_returned_after_issue CHECK (
        returned_at IS NULL
        OR returned_at >= issued_at
    ),
    CONSTRAINT ck_loan_renewal_count CHECK (renewal_count BETWEEN 0 AND 3),
    CONSTRAINT ck_loan_fine_waiver CHECK (
        fine_waived_amount <= fine_amount
    ),
    CONSTRAINT ck_loan_fine_invoice CHECK (
        fine_invoice_id IS NULL
        OR fine_amount > fine_waived_amount
    ),
    CONSTRAINT ck_loan_return_condition CHECK (
        return_condition IN ('good', 'worn', 'damaged')
    )
);

COMMENT ON TABLE library.loan IS 'Issue of one copy to one member. A copy is on at most one open loan (uix_loan_open_copy, 409 at the desk). trg_loan_guard enforces loanable copies, live memberships and loan limits; trg_loan_fine computes the overdue fine on return; trg_loan_sync keeps copy status and the reservation queue in step.';

COMMENT ON COLUMN library.loan.due_on IS 'Return date: issue date + library_membership.loan_period_days when not given; each renewal pushes it out by another period.';

COMMENT ON COLUMN library.loan.status IS 'open → returned (copy checked in at the desk) or lost (declared lost; fine = replacement price + overdue days).';

COMMENT ON COLUMN library.loan.renewal_count IS 'Renewals so far (max 3); a loan cannot be renewed while other members are queued for the book.';

COMMENT ON COLUMN library.loan.fine_per_day_amount IS 'Overdue fine per calendar day after due_on, frozen at issue time from the library policy.';

COMMENT ON COLUMN library.loan.fine_amount IS 'Fine charged: days late × fine_per_day_amount (computed on return by trg_loan_fine), plus the copy price when lost.';

COMMENT ON COLUMN library.loan.fine_waived_amount IS 'Part of the fine waived by the librarian (≤ fine_amount, ck_loan_fine_waiver).';

COMMENT ON COLUMN library.loan.fine_invoice_id IS 'finance.invoice (fee head library) that bills the unpaid fine to the student account; NULL while unbilled or when fully waived.';

COMMENT ON COLUMN library.loan.issued_by_user_id IS 'Librarian who issued the copy at the circulation desk.';

COMMENT ON COLUMN library.loan.received_by_user_id IS 'Librarian who checked the copy back in; required once returned.';

COMMENT ON COLUMN library.loan.return_condition IS 'Condition at return: good, worn or damaged (damaged sets the copy status to damaged).';

CREATE UNIQUE INDEX uix_loan_open_copy ON library.loan (book_copy_id)
WHERE
    status = 'open';

CREATE INDEX ix_loan_book_copy_id ON library.loan (book_copy_id);

CREATE INDEX ix_loan_library_membership_id_status ON library.loan (library_membership_id, status);

CREATE INDEX ix_loan_open_due_on ON library.loan (due_on)
WHERE
    status = 'open';

CREATE INDEX ix_loan_fine_invoice_id ON library.loan (fine_invoice_id)
WHERE
    fine_invoice_id IS NOT NULL;

CREATE INDEX ix_loan_issued_by_user_id ON library.loan (issued_by_user_id);

CREATE INDEX ix_loan_received_by_user_id ON library.loan (received_by_user_id)
WHERE
    received_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- reservation — queue of members waiting for a title
-- -----------------------------------------------------------------------------
CREATE TABLE library.reservation (
    reservation_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    book_id uuid NOT NULL REFERENCES library.book (book_id),
    library_membership_id uuid NOT NULL REFERENCES library.library_membership (library_membership_id),
    reserved_at timestamptz NOT NULL DEFAULT now(),
    status library.reservation_status NOT NULL DEFAULT 'active',
    queue_position smallint,
    book_copy_id uuid REFERENCES library.book_copy (book_copy_id),
    notified_at timestamptz,
    hold_until date,
    fulfilled_loan_id uuid REFERENCES library.loan (loan_id),
    fulfilled_at timestamptz,
    cancelled_at timestamptz,
    cancellation_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_reservation_queue_position CHECK (queue_position > 0),
    CONSTRAINT ck_reservation_hold CHECK (
        book_copy_id IS NULL
        OR hold_until IS NOT NULL
    ),
    CONSTRAINT ck_reservation_fulfilled CHECK (
        (status = 'fulfilled') = (
            fulfilled_loan_id IS NOT NULL
            AND fulfilled_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_reservation_cancelled CHECK (
        status <> 'cancelled'
        OR cancelled_at IS NOT NULL
    )
);

COMMENT ON TABLE library.reservation IS 'A member''s place in the queue for a title. When a copy comes back, the first active reservation gets it on hold (copy status reserved) until hold_until; issuing that copy to the member fulfils the reservation. One active reservation per member and title (uix_reservation_active_member).';

COMMENT ON COLUMN library.reservation.status IS 'active (queued or on hold) → fulfilled (loan issued), cancelled (by the member or librarian) or expired (hold not collected, fn_expire_reservations).';

COMMENT ON COLUMN library.reservation.queue_position IS 'Position among the active reservations of the title, 1 = next in line; assigned on insert and renumbered when the queue moves.';

COMMENT ON COLUMN library.reservation.book_copy_id IS 'Copy held on the shelf for this member once one is returned; NULL while still waiting. A copy is held for at most one reservation (uix_reservation_held_copy).';

COMMENT ON COLUMN library.reservation.notified_at IS 'When the member was told the copy is ready (comms notification).';

COMMENT ON COLUMN library.reservation.hold_until IS 'Last day to collect the held copy (3 days after it was set aside).';

COMMENT ON COLUMN library.reservation.fulfilled_loan_id IS 'Loan that fulfilled the reservation.';

CREATE UNIQUE INDEX uix_reservation_active_member ON library.reservation (
    book_id,
    library_membership_id
)
WHERE
    status = 'active';

CREATE UNIQUE INDEX uix_reservation_held_copy ON library.reservation (book_copy_id)
WHERE
    status = 'active'
    AND book_copy_id IS NOT NULL;

CREATE INDEX ix_reservation_book_id_queue ON library.reservation (book_id, queue_position)
WHERE
    status = 'active';

CREATE INDEX ix_reservation_book_id ON library.reservation (book_id);

CREATE INDEX ix_reservation_library_membership_id ON library.reservation (library_membership_id);

CREATE INDEX ix_reservation_book_copy_id ON library.reservation (book_copy_id)
WHERE
    book_copy_id IS NOT NULL;

CREATE INDEX ix_reservation_fulfilled_loan_id ON library.reservation (fulfilled_loan_id)
WHERE
    fulfilled_loan_id IS NOT NULL;

-- =============================================================================
-- Business-rule functions and triggers
-- =============================================================================

-- -----------------------------------------------------------------------------
-- A copy is shelved in a room of its own campus
-- -----------------------------------------------------------------------------
CREATE FUNCTION library.tg_book_copy_room_campus() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.room_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM core.room r
                        WHERE r.room_id = NEW.room_id AND r.campus_id = NEW.campus_id) THEN
        RAISE EXCEPTION 'room % is not on the campus of copy %', NEW.room_id, NEW.accession_no
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION library.tg_book_copy_room_campus () IS 'BEFORE INSERT/UPDATE on book_copy: the shelving room must belong to the copy''s campus.';

CREATE TRIGGER trg_book_copy_room_campus
    BEFORE INSERT OR UPDATE OF room_id, campus_id ON library.book_copy
    FOR EACH ROW EXECUTE FUNCTION library.tg_book_copy_room_campus();

-- -----------------------------------------------------------------------------
-- Issue guard: loanable copy, live membership, loan limit, renewals
-- -----------------------------------------------------------------------------
CREATE FUNCTION library.tg_loan_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    c        library.book_copy%ROWTYPE;
    m        library.library_membership%ROWTYPE;
    v_ref    boolean;
    v_open   integer;
    v_issued date := (NEW.issued_at AT TIME ZONE 'UTC')::date;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        -- Renewal: due_on moves out while the loan stays open.
        IF NEW.status = 'open' AND NEW.due_on > OLD.due_on THEN
            IF NEW.renewal_count <= OLD.renewal_count THEN
                NEW.renewal_count := OLD.renewal_count + 1;
            END IF;
            IF EXISTS (SELECT 1
                         FROM library.reservation r
                         JOIN library.book_copy bc ON bc.book_id = r.book_id
                        WHERE bc.book_copy_id = NEW.book_copy_id
                          AND r.status = 'active'
                          AND r.library_membership_id <> NEW.library_membership_id) THEN
                RAISE EXCEPTION 'loan % cannot be renewed: other members are waiting for this title', NEW.loan_id
                    USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_loan_guard';
            END IF;
        END IF;
        IF OLD.status <> 'open' AND NEW.status = 'open' THEN
            RAISE EXCEPTION 'loan % is closed and cannot be reopened', NEW.loan_id
                USING ERRCODE = 'check_violation';
        END IF;
        RETURN NEW;
    END IF;
    IF NEW.status <> 'open' THEN
        RETURN NEW;                                   -- back-loaded history: a closed loan holds no copy
    END IF;

    SELECT * INTO c FROM library.book_copy WHERE book_copy_id = NEW.book_copy_id FOR UPDATE;
    SELECT * INTO m FROM library.library_membership WHERE library_membership_id = NEW.library_membership_id;
    SELECT b.is_reference_only INTO v_ref FROM library.book b WHERE b.book_id = c.book_id;

    IF v_ref OR NOT c.is_loanable THEN
        RAISE EXCEPTION 'copy % is for reference only and cannot be loaned', c.accession_no
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_loan_guard';
    END IF;
    IF c.status = 'on_loan' THEN
        RAISE EXCEPTION 'copy % is already on loan', c.accession_no
            USING ERRCODE = 'unique_violation', CONSTRAINT = 'uix_loan_open_copy';
    END IF;
    IF c.status = 'reserved' AND NOT EXISTS (
            SELECT 1 FROM library.reservation r
             WHERE r.book_copy_id = c.book_copy_id AND r.status = 'active'
               AND r.library_membership_id = NEW.library_membership_id) THEN
        RAISE EXCEPTION 'copy % is on hold for another member', c.accession_no
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_loan_guard';
    END IF;
    IF c.status IN ('lost', 'damaged', 'withdrawn') THEN
        RAISE EXCEPTION 'copy % is % and cannot be loaned', c.accession_no, c.status
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_loan_guard';
    END IF;
    IF m.status <> 'active' OR NOT (m.validity @> v_issued) THEN
        RAISE EXCEPTION 'membership % is % or not valid on %', m.membership_no, m.status, v_issued
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_loan_guard';
    END IF;
    IF m.campus_id <> c.campus_id THEN
        RAISE EXCEPTION 'copy % belongs to another campus library than membership %', c.accession_no, m.membership_no
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_loan_guard';
    END IF;
    SELECT count(*) INTO v_open
      FROM library.loan l
     WHERE l.library_membership_id = NEW.library_membership_id AND l.status = 'open';
    IF v_open >= m.max_loans THEN
        RAISE EXCEPTION 'membership % already has % open loans (limit %)', m.membership_no, v_open, m.max_loans
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_loan_guard';
    END IF;
    IF NEW.due_on IS NULL THEN
        NEW.due_on := v_issued + m.loan_period_days;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION library.tg_loan_guard () IS 'BEFORE INSERT/UPDATE on loan: only loanable copies that are available (or on hold for this member) can be issued, to an active membership of the same campus that is below max_loans; due_on defaults to the loan period. Renewals are refused while others are queued for the title; closed loans cannot reopen. Loans inserted already closed (back-loaded history) skip the checks.';

CREATE TRIGGER trg_loan_guard
    BEFORE INSERT OR UPDATE ON library.loan
    FOR EACH ROW EXECUTE FUNCTION library.tg_loan_guard();

-- -----------------------------------------------------------------------------
-- Fine on return or loss
-- -----------------------------------------------------------------------------
CREATE FUNCTION library.fn_loan_fine(p_due date, p_returned date, p_per_day numeric) RETURNS numeric
    LANGUAGE sql
    IMMUTABLE
AS $$
    SELECT round(greatest(p_returned - p_due, 0) * p_per_day, 2);
$$;

COMMENT ON FUNCTION library.fn_loan_fine (date, date, numeric) IS 'Overdue fine: calendar days after the due date × fine per day (0 when returned on time). Used by trg_loan_fine and the overdue list (fine accrued so far).';

CREATE FUNCTION library.tg_loan_fine() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_price numeric;
BEGIN
    IF NEW.status = 'returned' AND OLD.status = 'open' THEN
        NEW.fine_amount := library.fn_loan_fine(NEW.due_on, (NEW.returned_at AT TIME ZONE 'UTC')::date,
                                                NEW.fine_per_day_amount);
    ELSIF NEW.status = 'lost' AND OLD.status = 'open' THEN
        SELECT coalesce(bc.price_amount, 0) INTO v_price
          FROM library.book_copy bc WHERE bc.book_copy_id = NEW.book_copy_id;
        NEW.fine_amount := v_price + library.fn_loan_fine(NEW.due_on, current_date, NEW.fine_per_day_amount);
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION library.tg_loan_fine () IS 'BEFORE UPDATE OF status on loan: on return fine_amount = days late × fine_per_day_amount; on loss the copy price (replacement cost) plus the overdue fine accrued so far.';

CREATE TRIGGER trg_loan_fine
    BEFORE UPDATE OF status ON library.loan
    FOR EACH ROW EXECUTE FUNCTION library.tg_loan_fine();

-- -----------------------------------------------------------------------------
-- Copy status and reservation queue follow the loans
-- -----------------------------------------------------------------------------
CREATE FUNCTION library.fn_hold_next_reservation(p_book_copy_id uuid, p_as_of date DEFAULT current_date)
    RETURNS boolean
    LANGUAGE plpgsql
AS $$
DECLARE
    v_reservation_id uuid;
BEGIN
    SELECT r.reservation_id INTO v_reservation_id
      FROM library.reservation r
      JOIN library.book_copy bc ON bc.book_id = r.book_id AND bc.book_copy_id = p_book_copy_id
      JOIN library.library_membership m ON m.library_membership_id = r.library_membership_id
     WHERE r.status = 'active' AND r.book_copy_id IS NULL AND m.campus_id = bc.campus_id
     ORDER BY r.queue_position, r.reserved_at
     LIMIT 1
       FOR UPDATE OF r;
    IF v_reservation_id IS NULL THEN
        UPDATE library.book_copy SET status = 'available' WHERE book_copy_id = p_book_copy_id;
        RETURN false;
    END IF;
    UPDATE library.reservation
       SET book_copy_id = p_book_copy_id, hold_until = p_as_of + 3, notified_at = now()
     WHERE reservation_id = v_reservation_id;
    UPDATE library.book_copy SET status = 'reserved' WHERE book_copy_id = p_book_copy_id;
    RETURN true;
END;
$$;

COMMENT ON FUNCTION library.fn_hold_next_reservation (uuid, date) IS 'Puts a returned copy on hold for the first waiting reservation of its title at the same campus (status reserved, hold for 3 days); otherwise makes it available. Returns true when a hold was placed.';

CREATE FUNCTION library.tg_loan_sync() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_book_id uuid;
BEGIN
    IF TG_OP = 'INSERT' AND NEW.status <> 'open' THEN
        NULL;                                         -- back-loaded history: nothing to sync
    ELSIF TG_OP = 'INSERT' THEN
        UPDATE library.book_copy SET status = 'on_loan' WHERE book_copy_id = NEW.book_copy_id;
        SELECT bc.book_id INTO v_book_id FROM library.book_copy bc WHERE bc.book_copy_id = NEW.book_copy_id;
        -- Borrowing a reserved title fulfils the member's reservation and moves the queue up.
        UPDATE library.reservation r
           SET status = 'fulfilled', fulfilled_loan_id = NEW.loan_id, fulfilled_at = NEW.issued_at,
               book_copy_id = NEW.book_copy_id, hold_until = coalesce(r.hold_until, NEW.due_on),
               queue_position = NULL
         WHERE r.book_id = v_book_id AND r.library_membership_id = NEW.library_membership_id
           AND r.status = 'active';
        IF FOUND THEN
            PERFORM library.fn_renumber_queue(v_book_id);
        END IF;
    ELSIF OLD.status = 'open' AND NEW.status = 'returned' THEN
        IF NEW.return_condition = 'damaged' THEN
            UPDATE library.book_copy SET status = 'damaged', condition_note = coalesce(NEW.notes, condition_note)
             WHERE book_copy_id = NEW.book_copy_id;
        ELSE
            PERFORM library.fn_hold_next_reservation(NEW.book_copy_id, (NEW.returned_at AT TIME ZONE 'UTC')::date);
        END IF;
    ELSIF OLD.status = 'open' AND NEW.status = 'lost' THEN
        UPDATE library.book_copy SET status = 'lost' WHERE book_copy_id = NEW.book_copy_id;
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION library.tg_loan_sync () IS 'AFTER INSERT/UPDATE OF status on loan: issuing marks the copy on_loan and fulfils the member''s reservation; returning puts the copy on hold for the next reservation or back to available (damaged when returned damaged); losing marks it lost. Loans inserted already closed change nothing.';

-- -----------------------------------------------------------------------------
-- Reservation queue
-- -----------------------------------------------------------------------------
CREATE FUNCTION library.fn_renumber_queue(p_book_id uuid) RETURNS void
    LANGUAGE sql
AS $$
    UPDATE library.reservation r
       SET queue_position = q.pos
      FROM (SELECT reservation_id,
                   row_number() OVER (ORDER BY queue_position NULLS LAST, reserved_at)::smallint AS pos
              FROM library.reservation
             WHERE book_id = p_book_id AND status = 'active') q
     WHERE r.reservation_id = q.reservation_id
       AND r.queue_position IS DISTINCT FROM q.pos;
$$;

COMMENT ON FUNCTION library.fn_renumber_queue (uuid) IS 'Renumbers the active reservations of a title 1, 2, 3 … in queue order after a reservation leaves the queue.';

CREATE TRIGGER trg_loan_sync
    AFTER INSERT OR UPDATE OF status ON library.loan
    FOR EACH ROW EXECUTE FUNCTION library.tg_loan_sync();

CREATE FUNCTION library.tg_reservation_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    m library.library_membership%ROWTYPE;
BEGIN
    IF NEW.status <> 'active' THEN
        RETURN NEW;                                   -- back-loaded history: not in the queue
    END IF;
    SELECT * INTO m FROM library.library_membership WHERE library_membership_id = NEW.library_membership_id;
    IF m.status <> 'active' THEN
        RAISE EXCEPTION 'membership % is % and cannot reserve', m.membership_no, m.status
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_reservation_guard';
    END IF;
    IF EXISTS (SELECT 1
                 FROM library.loan l
                 JOIN library.book_copy bc ON bc.book_copy_id = l.book_copy_id
                WHERE l.library_membership_id = NEW.library_membership_id
                  AND l.status = 'open' AND bc.book_id = NEW.book_id) THEN
        RAISE EXCEPTION 'member % already has this title on loan', m.membership_no
            USING ERRCODE = 'check_violation', CONSTRAINT = 'trg_reservation_guard';
    END IF;
    IF NEW.queue_position IS NULL THEN
        SELECT coalesce(max(r.queue_position), 0) + 1 INTO NEW.queue_position
          FROM library.reservation r
         WHERE r.book_id = NEW.book_id AND r.status = 'active';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION library.tg_reservation_guard () IS 'BEFORE INSERT on reservation: only active members may reserve, not a title they already have on loan; the new reservation joins the end of the queue. Reservations inserted already closed (history) skip the checks.';

CREATE TRIGGER trg_reservation_guard
    BEFORE INSERT ON library.reservation
    FOR EACH ROW EXECUTE FUNCTION library.tg_reservation_guard();

CREATE FUNCTION library.tg_reservation_sync() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.status = 'active' AND NEW.status IN ('cancelled', 'expired') THEN
        UPDATE library.reservation SET queue_position = NULL
         WHERE reservation_id = NEW.reservation_id AND queue_position IS NOT NULL;
        PERFORM library.fn_renumber_queue(NEW.book_id);
        -- A held copy passes to the next member in line (or back to the shelf).
        IF NEW.book_copy_id IS NOT NULL THEN
            UPDATE library.reservation SET book_copy_id = NULL, hold_until = NULL
             WHERE reservation_id = NEW.reservation_id;
            PERFORM library.fn_hold_next_reservation(NEW.book_copy_id);
        END IF;
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION library.tg_reservation_sync () IS 'AFTER UPDATE OF status on reservation: a cancelled or expired reservation leaves the queue (renumbered) and releases its held copy to the next member or the shelf.';

CREATE TRIGGER trg_reservation_sync
    AFTER UPDATE OF status ON library.reservation
    FOR EACH ROW EXECUTE FUNCTION library.tg_reservation_sync();

-- -----------------------------------------------------------------------------
-- Nightly job: uncollected holds expire
-- -----------------------------------------------------------------------------
CREATE FUNCTION library.fn_expire_reservations(p_as_of date DEFAULT current_date) RETURNS integer
    LANGUAGE sql
AS $$
    WITH changed AS (
        UPDATE library.reservation r
           SET status = 'expired'
         WHERE r.status = 'active'
           AND r.book_copy_id IS NOT NULL
           AND r.hold_until < p_as_of
        RETURNING 1)
    SELECT count(*)::integer FROM changed;
$$;

COMMENT ON FUNCTION library.fn_expire_reservations (date) IS 'Nightly job: active reservations whose hold was not collected by hold_until expire; trg_reservation_sync passes the copy on. Returns the number expired.';

-- =============================================================================
-- 24 · transport — vehicles, maintenance, routes, stops, student assignments, trips
-- Module doc: docs/modules/24-transport.md
-- Depends on: core (campus, vendor), hr (staff), academic (academic_year),
--             sis (student).
-- A route is served by one vehicle with a driver and an optional attendant; its
-- ordered stops (route_stop) carry the pickup and drop times. A student rides
-- from exactly one route stop at a time (ex_student_transport_student_overlap),
-- and a route never carries more riders than its vehicle has seats
-- (trg_student_transport_capacity). Every run of a route is a trip_log row with
-- the driver's stop check-ins.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Private ENUMs (fixed workflow states of this module)
-- -----------------------------------------------------------------------------
CREATE TYPE transport.trip_status AS ENUM ('scheduled', 'in_progress', 'completed', 'cancelled');

COMMENT ON TYPE transport.trip_status IS 'Trip workflow: scheduled -> in_progress (driver starts) -> completed; or cancelled before it starts.';

-- -----------------------------------------------------------------------------
-- vehicle — fleet register with statutory compliance dates
-- -----------------------------------------------------------------------------
CREATE TABLE transport.vehicle (
    vehicle_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    registration_no varchar(20) NOT NULL,
    fleet_no varchar(20) NOT NULL,
    vehicle_type varchar(20) NOT NULL DEFAULT 'bus',
    make text NOT NULL,
    model text NOT NULL,
    manufacture_year smallint NOT NULL,
    seating_capacity smallint NOT NULL,
    fuel_type varchar(20) NOT NULL DEFAULT 'diesel',
    odometer_km integer NOT NULL DEFAULT 0,
    gps_device_id varchar(40),
    has_cctv boolean NOT NULL DEFAULT false,
    has_speed_governor boolean NOT NULL DEFAULT false,
    insurance_provider text,
    insurance_policy_no varchar(40),
    insurance_expiry_on date NOT NULL,
    fitness_certificate_no varchar(40),
    fitness_expiry_on date NOT NULL,
    permit_no varchar(40),
    permit_expiry_on date,
    emission_certificate_no varchar(40),
    emission_expiry_on date,
    status varchar(20) NOT NULL DEFAULT 'active',
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_vehicle_registration_no UNIQUE (registration_no),
    CONSTRAINT uq_vehicle_campus_fleet_no UNIQUE (campus_id, fleet_no),
    CONSTRAINT ck_vehicle_type CHECK (
        vehicle_type IN (
            'bus',
            'minibus',
            'van',
            'car'
        )
    ),
    CONSTRAINT ck_vehicle_fuel_type CHECK (
        fuel_type IN (
            'diesel',
            'petrol',
            'cng',
            'electric',
            'hybrid'
        )
    ),
    CONSTRAINT ck_vehicle_status CHECK (
        status IN (
            'active',
            'in_maintenance',
            'retired'
        )
    ),
    CONSTRAINT ck_vehicle_manufacture_year CHECK (
        manufacture_year BETWEEN 1990 AND 2100
    ),
    CONSTRAINT ck_vehicle_seating_capacity CHECK (
        seating_capacity BETWEEN 1 AND 120
    ),
    CONSTRAINT ck_vehicle_odometer CHECK (odometer_km >= 0)
);

COMMENT ON TABLE transport.vehicle IS 'School vehicle (bus, minibus, van) owned or leased by a campus, with seating capacity and statutory compliance dates (insurance, fitness, permit, emission).';

COMMENT ON COLUMN transport.vehicle.fleet_no IS 'Short fleet number painted on the vehicle (e.g. BUS-01); unique per campus.';

COMMENT ON COLUMN transport.vehicle.seating_capacity IS 'Licensed passenger seats excluding driver and attendant; caps active student_transport assignments on the routes it serves.';

COMMENT ON COLUMN transport.vehicle.odometer_km IS 'Last known odometer reading; advanced by completed trip_log and vehicle_maintenance rows.';

COMMENT ON COLUMN transport.vehicle.insurance_expiry_on IS 'Insurance cover end date; fn_vehicle_compliance_alerts lists vehicles expiring within the alert window.';

COMMENT ON COLUMN transport.vehicle.fitness_expiry_on IS 'Road-worthiness (fitness) certificate expiry; an expired certificate blocks new trips (trg_trip_log_vehicle_ready).';

COMMENT ON COLUMN transport.vehicle.permit_expiry_on IS 'Route or contract-carriage permit expiry, where the authority issues one.';

COMMENT ON COLUMN transport.vehicle.emission_expiry_on IS 'Emission (pollution-under-control) certificate expiry.';

COMMENT ON COLUMN transport.vehicle.status IS 'active = in service; in_maintenance = set while a vehicle_maintenance job is in progress (trg_vehicle_maintenance_sync_status); retired = disposed, kept for history.';

CREATE INDEX ix_vehicle_campus_id ON transport.vehicle (campus_id);

-- -----------------------------------------------------------------------------
-- vehicle_maintenance — service, repair and inspection jobs
-- -----------------------------------------------------------------------------
CREATE TABLE transport.vehicle_maintenance (
    vehicle_maintenance_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    vehicle_id uuid NOT NULL REFERENCES transport.vehicle (vehicle_id),
    vendor_id uuid REFERENCES core.vendor (vendor_id),
    maintenance_type varchar(20) NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'scheduled',
    scheduled_on date NOT NULL,
    started_on date,
    completed_on date,
    odometer_km integer,
    description text NOT NULL,
    cost_amount core.amount NOT NULL DEFAULT 0,
    invoice_no varchar(40),
    next_service_due_on date,
    next_service_due_km integer,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_vehicle_maintenance_type CHECK (
        maintenance_type IN (
            'scheduled_service',
            'repair',
            'inspection',
            'tyres',
            'accident',
            'other'
        )
    ),
    CONSTRAINT ck_vehicle_maintenance_status CHECK (
        status IN (
            'scheduled',
            'in_progress',
            'completed',
            'cancelled'
        )
    ),
    CONSTRAINT ck_vehicle_maintenance_dates CHECK (
        completed_on IS NULL
        OR completed_on >= coalesce(started_on, scheduled_on)
    ),
    CONSTRAINT ck_vehicle_maintenance_started CHECK (
        status NOT IN ('in_progress', 'completed')
        OR started_on IS NOT NULL
    ),
    CONSTRAINT ck_vehicle_maintenance_completed CHECK (
        (status = 'completed') = (completed_on IS NOT NULL)
    ),
    CONSTRAINT ck_vehicle_maintenance_odometer CHECK (
        odometer_km IS NULL
        OR odometer_km >= 0
    ),
    CONSTRAINT ck_vehicle_maintenance_next_km CHECK (
        next_service_due_km IS NULL
        OR next_service_due_km > coalesce(odometer_km, 0)
    )
);

COMMENT ON TABLE transport.vehicle_maintenance IS 'Maintenance job on a vehicle (scheduled service, repair, inspection), optionally done by an external vendor, with cost and next-service due date or mileage.';

COMMENT ON COLUMN transport.vehicle_maintenance.status IS 'scheduled -> in_progress -> completed, or cancelled. While in_progress the vehicle is in_maintenance.';

COMMENT ON COLUMN transport.vehicle_maintenance.cost_amount IS 'Total job cost (parts and labour) in organization currency; 0 for in-house checks.';

COMMENT ON COLUMN transport.vehicle_maintenance.next_service_due_on IS 'Date of the next service recommended by the workshop; feeds compliance alerts.';

COMMENT ON COLUMN transport.vehicle_maintenance.next_service_due_km IS 'Odometer reading at which the next service is due.';

CREATE INDEX ix_vehicle_maintenance_vehicle_id ON transport.vehicle_maintenance (vehicle_id, scheduled_on);

CREATE INDEX ix_vehicle_maintenance_vendor_id ON transport.vehicle_maintenance (vendor_id);

CREATE UNIQUE INDEX uix_vehicle_maintenance_in_progress ON transport.vehicle_maintenance (vehicle_id)
WHERE
    status = 'in_progress';

-- -----------------------------------------------------------------------------
-- route — a named bus route served by a vehicle, driver and attendant
-- -----------------------------------------------------------------------------
CREATE TABLE transport.route (
    route_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    description text,
    vehicle_id uuid REFERENCES transport.vehicle (vehicle_id),
    driver_staff_id uuid REFERENCES hr.staff (staff_id),
    attendant_staff_id uuid REFERENCES hr.staff (staff_id),
    start_point text NOT NULL,
    end_point text NOT NULL,
    distance_km numeric(6, 2),
    pickup_start_time time,
    drop_start_time time,
    term_fee_amount core.amount NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_route_campus_code UNIQUE (campus_id, code),
    CONSTRAINT ck_route_crew CHECK (
        attendant_staff_id IS NULL
        OR attendant_staff_id <> driver_staff_id
    ),
    CONSTRAINT ck_route_distance CHECK (
        distance_km IS NULL
        OR distance_km > 0
    ),
    CONSTRAINT ck_route_active_crewed CHECK (
        NOT is_active
        OR (
            vehicle_id IS NOT NULL
            AND driver_staff_id IS NOT NULL
        )
    )
);

COMMENT ON TABLE transport.route IS 'Bus route of a campus: the vehicle, driver and attendant assigned to it, its end points and departure times. Stops are ordered in route_stop.';

COMMENT ON COLUMN transport.route.code IS 'Short route code shown on the bus and in the parent portal (R1, R2 …); unique per campus.';

COMMENT ON COLUMN transport.route.driver_staff_id IS 'Regular driver (hr.staff with designation driver); the driver of a particular run is recorded on trip_log.';

COMMENT ON COLUMN transport.route.attendant_staff_id IS 'Bus attendant or conductor responsible for the children on board; must differ from the driver.';

COMMENT ON COLUMN transport.route.pickup_start_time IS 'Departure time of the morning (pickup) run from the first stop.';

COMMENT ON COLUMN transport.route.drop_start_time IS 'Departure time of the afternoon (drop) run from campus.';

COMMENT ON COLUMN transport.route.term_fee_amount IS 'Default transport fee per term; finance bills it with fee head transport.';

COMMENT ON COLUMN transport.route.is_active IS 'An active route must have a vehicle and a driver (ck_route_active_crewed).';

CREATE INDEX ix_route_campus_id ON transport.route (campus_id);

CREATE INDEX ix_route_vehicle_id ON transport.route (vehicle_id);

CREATE INDEX ix_route_driver_staff_id ON transport.route (driver_staff_id);

CREATE INDEX ix_route_attendant_staff_id ON transport.route (attendant_staff_id);

-- -----------------------------------------------------------------------------
-- stop — a pickup or drop point, shareable by several routes
-- -----------------------------------------------------------------------------
CREATE TABLE transport.stop (
    stop_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    landmark text,
    address_line text,
    latitude numeric(9, 6),
    longitude numeric(9, 6),
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_stop_campus_code UNIQUE (campus_id, code),
    CONSTRAINT ck_stop_latitude CHECK (
        latitude IS NULL
        OR latitude BETWEEN -90 AND 90
    ),
    CONSTRAINT ck_stop_longitude CHECK (
        longitude IS NULL
        OR longitude BETWEEN -180 AND 180
    ),
    CONSTRAINT ck_stop_coordinates CHECK (
        (latitude IS NULL) = (longitude IS NULL)
    )
);

COMMENT ON TABLE transport.stop IS 'Physical pickup or drop point (street corner, gate, landmark) with GPS coordinates; one stop can be served by several routes.';

COMMENT ON COLUMN transport.stop.latitude IS 'WGS84 latitude for the route map; given together with longitude.';

CREATE INDEX ix_stop_campus_id ON transport.stop (campus_id);

-- -----------------------------------------------------------------------------
-- route_stop — ordered stops of a route with timings (API: /routes/{id}/stops)
-- -----------------------------------------------------------------------------
CREATE TABLE transport.route_stop (
    route_stop_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    route_id uuid NOT NULL REFERENCES transport.route (route_id) ON DELETE CASCADE,
    stop_id uuid NOT NULL REFERENCES transport.stop (stop_id),
    stop_sequence smallint NOT NULL,
    pickup_time time,
    drop_time time,
    distance_from_campus_km numeric(6, 2),
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_route_stop_route_stop UNIQUE (route_id, stop_id),
    CONSTRAINT uq_route_stop_route_sequence UNIQUE (route_id, stop_sequence),
    CONSTRAINT ck_route_stop_sequence CHECK (stop_sequence > 0),
    CONSTRAINT ck_route_stop_times CHECK (
        pickup_time IS NOT NULL
        OR drop_time IS NOT NULL
    ),
    CONSTRAINT ck_route_stop_distance CHECK (
        distance_from_campus_km IS NULL
        OR distance_from_campus_km >= 0
    )
);

COMMENT ON TABLE transport.route_stop IS 'Stop of a route in running order, with the scheduled pickup (morning) and drop (afternoon) times. Students are assigned to a route_stop.';

COMMENT ON COLUMN transport.route_stop.stop_sequence IS 'Position of the stop on the morning run (1 = first pickup); the afternoon run serves the stops in reverse order.';

COMMENT ON COLUMN transport.route_stop.pickup_time IS 'Scheduled morning pickup time at this stop.';

COMMENT ON COLUMN transport.route_stop.drop_time IS 'Scheduled afternoon drop time at this stop.';

CREATE INDEX ix_route_stop_stop_id ON transport.route_stop (stop_id);

-- -----------------------------------------------------------------------------
-- student_transport — which stop a student boards at, for which period
-- -----------------------------------------------------------------------------
CREATE TABLE transport.student_transport (
    student_transport_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    route_stop_id uuid NOT NULL REFERENCES transport.route_stop (route_stop_id),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    service_type varchar(20) NOT NULL DEFAULT 'both',
    start_date date NOT NULL,
    end_date date,
    validity daterange GENERATED ALWAYS AS (
        daterange (start_date, end_date, '[]')
    ) STORED,
    status varchar(20) NOT NULL DEFAULT 'active',
    pickup_person_note text,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_student_transport_service_type CHECK (
        service_type IN (
            'both',
            'pickup_only',
            'drop_only'
        )
    ),
    CONSTRAINT ck_student_transport_status CHECK (
        status IN (
            'active',
            'suspended',
            'ended',
            'cancelled'
        )
    ),
    CONSTRAINT ck_student_transport_dates CHECK (
        end_date IS NULL
        OR end_date >= start_date
    ),
    CONSTRAINT ck_student_transport_ended CHECK (
        status <> 'ended'
        OR end_date IS NOT NULL
    ),
    CONSTRAINT ex_student_transport_student_overlap EXCLUDE USING gist (
        student_id
        WITH
            =,
            validity
        WITH
            &&
    )
    WHERE (
            status IN ('active', 'suspended')
        )
);

COMMENT ON TABLE transport.student_transport IS 'Assignment of a student to a route stop for a period of an academic year. A student has at most one live assignment at any date (ex_student_transport_student_overlap).';

COMMENT ON COLUMN transport.student_transport.service_type IS 'both = morning pickup and afternoon drop; pickup_only or drop_only for one-way riders.';

COMMENT ON COLUMN transport.student_transport.validity IS 'Generated [start_date, end_date] range (open-ended when end_date is NULL) used by the overlap exclusion and the capacity check.';

COMMENT ON COLUMN transport.student_transport.status IS 'active = rides; suspended = temporarily not riding but seat kept; ended = closed with end_date; cancelled = entered in error. Only active and suspended rows hold a seat.';

COMMENT ON COLUMN transport.student_transport.pickup_person_note IS 'Who may receive the child at the stop on the drop run (must match an authorised guardian).';

CREATE INDEX ix_student_transport_student_id ON transport.student_transport (student_id);

CREATE INDEX ix_student_transport_route_stop_id ON transport.student_transport (route_stop_id);

CREATE INDEX ix_student_transport_academic_year_id ON transport.student_transport (academic_year_id);

-- -----------------------------------------------------------------------------
-- trip_log — one run of a route (pickup or drop) with driver check-ins
-- -----------------------------------------------------------------------------
CREATE TABLE transport.trip_log (
    trip_log_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    route_id uuid NOT NULL REFERENCES transport.route (route_id),
    vehicle_id uuid NOT NULL REFERENCES transport.vehicle (vehicle_id),
    driver_staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    trip_date date NOT NULL,
    direction transport.trip_direction NOT NULL,
    status transport.trip_status NOT NULL DEFAULT 'scheduled',
    started_at timestamptz,
    ended_at timestamptz,
    odometer_start_km integer,
    odometer_end_km integer,
    distance_km integer GENERATED ALWAYS AS (
        odometer_end_km - odometer_start_km
    ) STORED,
    last_route_stop_id uuid REFERENCES transport.route_stop (route_stop_id),
    stop_checkins jsonb NOT NULL DEFAULT '[]'::jsonb,
    students_boarded smallint NOT NULL DEFAULT 0,
    delay_minutes smallint NOT NULL DEFAULT 0,
    incident_notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_trip_log_route_date_direction UNIQUE (
        route_id,
        trip_date,
        direction
    ),
    CONSTRAINT ck_trip_log_times CHECK (
        ended_at IS NULL
        OR ended_at >= started_at
    ),
    CONSTRAINT ck_trip_log_started CHECK (
        status IN ('scheduled', 'cancelled')
        OR started_at IS NOT NULL
    ),
    CONSTRAINT ck_trip_log_completed CHECK (
        status <> 'completed'
        OR ended_at IS NOT NULL
    ),
    CONSTRAINT ck_trip_log_odometer CHECK (
        odometer_end_km IS NULL
        OR odometer_end_km >= odometer_start_km
    ),
    CONSTRAINT ck_trip_log_checkins CHECK (
        jsonb_typeof(stop_checkins) = 'array'
    ),
    CONSTRAINT ck_trip_log_counts CHECK (
        students_boarded >= 0
        AND delay_minutes >= 0
    )
);

COMMENT ON TABLE transport.trip_log IS 'One run of a route on a date (morning pickup or afternoon drop): vehicle and driver actually used, start and end times, odometer and the stop-by-stop check-ins made in the driver app.';

COMMENT ON COLUMN transport.trip_log.driver_staff_id IS 'Driver who actually drove this run (may be a relief driver instead of route.driver_staff_id).';

COMMENT ON COLUMN transport.trip_log.status IS 'scheduled -> in_progress -> completed, or cancelled. A vehicle or driver has at most one trip in progress (uix_trip_log_*_in_progress).';

COMMENT ON COLUMN transport.trip_log.distance_km IS 'Generated: odometer_end_km - odometer_start_km.';

COMMENT ON COLUMN transport.trip_log.last_route_stop_id IS 'Most recent stop the driver checked in at; drives the live "bus is at" banner in the parent portal.';

COMMENT ON COLUMN transport.trip_log.stop_checkins IS 'JSON array of check-ins: [{"route_stop_id", "arrived_at", "boarded", "alighted"}], appended by POST /trip-logs/{trip_log_id}/check-in.';

COMMENT ON COLUMN transport.trip_log.students_boarded IS 'Head count on board, maintained from the check-ins.';

COMMENT ON COLUMN transport.trip_log.delay_minutes IS 'Minutes behind the route_stop schedule at the last check-in.';

CREATE INDEX ix_trip_log_route_id ON transport.trip_log (route_id, trip_date);

CREATE INDEX ix_trip_log_vehicle_id ON transport.trip_log (vehicle_id);

CREATE INDEX ix_trip_log_driver_staff_id ON transport.trip_log (driver_staff_id, trip_date);

CREATE INDEX ix_trip_log_last_route_stop_id ON transport.trip_log (last_route_stop_id);

CREATE UNIQUE INDEX uix_trip_log_vehicle_in_progress ON transport.trip_log (vehicle_id)
WHERE
    status = 'in_progress';

CREATE UNIQUE INDEX uix_trip_log_driver_in_progress ON transport.trip_log (driver_staff_id)
WHERE
    status = 'in_progress';

-- =============================================================================
-- Module functions and triggers
-- =============================================================================

-- A route never carries more live riders than its vehicle has seats.
CREATE FUNCTION transport.tg_student_transport_capacity() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_route_id  uuid;
    v_capacity  smallint;
    v_riders    int;
BEGIN
    IF NEW.status NOT IN ('active', 'suspended') THEN
        RETURN NEW;
    END IF;
    SELECT rs.route_id, v.seating_capacity
      INTO v_route_id, v_capacity
      FROM transport.route_stop rs
      JOIN transport.route r ON r.route_id = rs.route_id
      LEFT JOIN transport.vehicle v ON v.vehicle_id = r.vehicle_id
     WHERE rs.route_stop_id = NEW.route_stop_id;
    IF v_capacity IS NULL THEN
        RAISE EXCEPTION 'Route of stop % has no vehicle assigned; students cannot be assigned to it', NEW.route_stop_id
            USING ERRCODE = 'check_violation';
    END IF;
    SELECT count(*)
      INTO v_riders
      FROM transport.student_transport st
      JOIN transport.route_stop rs ON rs.route_stop_id = st.route_stop_id
     WHERE rs.route_id = v_route_id
       AND st.status IN ('active', 'suspended')
       AND st.validity && daterange(NEW.start_date, NEW.end_date, '[]')
       AND st.student_transport_id <> NEW.student_transport_id;
    IF v_riders >= v_capacity THEN
        RAISE EXCEPTION 'Route % is full: % of % seats already assigned for the requested period', v_route_id, v_riders, v_capacity
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION transport.tg_student_transport_capacity () IS 'BEFORE INSERT/UPDATE on student_transport: rejects an assignment when the route''s vehicle seats are all taken for an overlapping period.';

CREATE TRIGGER trg_student_transport_capacity
    BEFORE INSERT OR UPDATE OF route_stop_id, status, start_date, end_date ON transport.student_transport
    FOR EACH ROW EXECUTE FUNCTION transport.tg_student_transport_capacity();

-- A trip can start only with an active vehicle whose fitness and insurance are valid on the trip date.
CREATE FUNCTION transport.tg_trip_log_vehicle_ready() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_vehicle transport.vehicle%ROWTYPE;
BEGIN
    IF NEW.status = 'cancelled' THEN
        RETURN NEW;
    END IF;
    SELECT * INTO v_vehicle FROM transport.vehicle WHERE vehicle_id = NEW.vehicle_id;
    IF v_vehicle.status <> 'active' THEN
        RAISE EXCEPTION 'Vehicle % is % and cannot run trips', v_vehicle.registration_no, v_vehicle.status
            USING ERRCODE = 'check_violation';
    END IF;
    IF v_vehicle.fitness_expiry_on < NEW.trip_date OR v_vehicle.insurance_expiry_on < NEW.trip_date THEN
        RAISE EXCEPTION 'Vehicle % has an expired fitness certificate or insurance on %', v_vehicle.registration_no, NEW.trip_date
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION transport.tg_trip_log_vehicle_ready () IS 'BEFORE INSERT/UPDATE OF vehicle_id, trip_date on trip_log: the vehicle must be active with fitness and insurance valid on the trip date.';

CREATE TRIGGER trg_trip_log_vehicle_ready
    BEFORE INSERT OR UPDATE OF vehicle_id, trip_date ON transport.trip_log
    FOR EACH ROW EXECUTE FUNCTION transport.tg_trip_log_vehicle_ready();

-- Completed trips advance the vehicle odometer.
CREATE FUNCTION transport.tg_trip_log_update_odometer() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status = 'completed' AND NEW.odometer_end_km IS NOT NULL THEN
        UPDATE transport.vehicle
           SET odometer_km = greatest(odometer_km, NEW.odometer_end_km)
         WHERE vehicle_id = NEW.vehicle_id;
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION transport.tg_trip_log_update_odometer () IS 'AFTER INSERT/UPDATE on trip_log: a completed trip moves vehicle.odometer_km forward (never backwards).';

CREATE TRIGGER trg_trip_log_update_odometer
    AFTER INSERT OR UPDATE OF status, odometer_end_km ON transport.trip_log
    FOR EACH ROW EXECUTE FUNCTION transport.tg_trip_log_update_odometer();

-- Maintenance in progress takes the vehicle out of service; completion returns it.
CREATE FUNCTION transport.tg_vehicle_maintenance_sync_status() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status = 'in_progress' THEN
        UPDATE transport.vehicle SET status = 'in_maintenance'
         WHERE vehicle_id = NEW.vehicle_id AND status = 'active';
    ELSIF NEW.status IN ('completed', 'cancelled') AND TG_OP = 'UPDATE' AND OLD.status = 'in_progress' THEN
        UPDATE transport.vehicle
           SET status = 'active',
               odometer_km = greatest(odometer_km, coalesce(NEW.odometer_km, 0))
         WHERE vehicle_id = NEW.vehicle_id AND status = 'in_maintenance';
    END IF;
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION transport.tg_vehicle_maintenance_sync_status () IS 'AFTER INSERT/UPDATE OF status on vehicle_maintenance: in_progress sets the vehicle to in_maintenance; completing or cancelling the job sets it back to active.';

CREATE TRIGGER trg_vehicle_maintenance_sync_status
    AFTER INSERT OR UPDATE OF status ON transport.vehicle_maintenance
    FOR EACH ROW EXECUTE FUNCTION transport.tg_vehicle_maintenance_sync_status();

-- Compliance dashboard: documents expiring within a window (or already expired).
CREATE FUNCTION transport.fn_vehicle_compliance_alerts(p_on date DEFAULT current_date, p_within_days int DEFAULT 30)
    RETURNS TABLE (vehicle_id uuid, registration_no varchar, document text, expires_on date, days_left int)
    LANGUAGE sql STABLE
AS $$
    SELECT v.vehicle_id, v.registration_no, d.document, d.expires_on, (d.expires_on - p_on)::int
      FROM transport.vehicle v
      CROSS JOIN LATERAL (VALUES ('insurance', v.insurance_expiry_on),
                                 ('fitness', v.fitness_expiry_on),
                                 ('permit', v.permit_expiry_on),
                                 ('emission', v.emission_expiry_on)) AS d (document, expires_on)
     WHERE v.status <> 'retired'
       AND d.expires_on IS NOT NULL
       AND d.expires_on <= p_on + p_within_days
     ORDER BY d.expires_on
$$;

COMMENT ON FUNCTION transport.fn_vehicle_compliance_alerts (date, int) IS 'Vehicle documents (insurance, fitness, permit, emission) that expire within p_within_days of p_on or have already expired; negative days_left = overdue.';

-- =============================================================================
-- 25 · hostel — hostels, rooms, beds, bed allocations, outpasses, mess menus
-- Module doc: docs/modules/25-hostel.md
-- Depends on: core (campus, building), people (person, for the gender policy),
--             iam (app_user), hr (staff), academic (academic_year), sis (student).
-- Occupancy is never stored: a bed is occupied when it has a live bed_allocation
-- covering the date. A bed cannot be allocated twice for overlapping periods and
-- a student cannot hold two beds at once (ex_bed_allocation_*_overlap).
-- Outpasses follow requested -> approved -> checked_out -> returned.
-- mess_menu is the boarders' fixed weekly mess plan; pay-per-item cafeterias
-- belong to the canteen module (docs/01-conventions.md §8).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Private ENUMs (fixed workflow states of this module)
-- -----------------------------------------------------------------------------
CREATE TYPE hostel.allocation_status AS ENUM ('reserved', 'active', 'ended', 'cancelled');

COMMENT ON TYPE hostel.allocation_status IS 'Bed allocation lifecycle: reserved (booked, not yet checked in) -> active (checked in) -> ended (checked out); cancelled before check-in.';

CREATE TYPE hostel.outpass_status AS ENUM ('requested', 'approved', 'rejected', 'cancelled', 'checked_out', 'returned');

COMMENT ON TYPE hostel.outpass_status IS 'Outpass workflow: requested -> approved | rejected | cancelled; approved -> checked_out (gate) | cancelled; checked_out -> returned.';

-- -----------------------------------------------------------------------------
-- hostel — a residence block of a campus with its warden
-- -----------------------------------------------------------------------------
CREATE TABLE hostel.hostel (
    hostel_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    building_id uuid REFERENCES core.building (building_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    gender_policy hostel.gender_policy NOT NULL,
    warden_staff_id uuid REFERENCES hr.staff (staff_id),
    phone core.phone,
    curfew_time time NOT NULL DEFAULT '21:00',
    visiting_hours text,
    term_fee_amount core.amount NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_hostel_campus_code UNIQUE (campus_id, code)
);

COMMENT ON TABLE hostel.hostel IS 'Hostel (boarding house or residence wing) of a campus, with its gender policy, warden, curfew and default term fee.';

COMMENT ON COLUMN hostel.hostel.gender_policy IS 'boys, girls or co_ed; boys and girls hostels only accept students of the matching gender (trg_bed_allocation_rules).';

COMMENT ON COLUMN hostel.hostel.warden_staff_id IS 'Resident warden (hr.staff, designation hostel_warden) who approves outpasses and allocations.';

COMMENT ON COLUMN hostel.hostel.curfew_time IS 'Latest return time for day outpasses; returns after it are flagged as late.';

COMMENT ON COLUMN hostel.hostel.term_fee_amount IS 'Default boarding fee per term; finance bills it with fee head hostel.';

CREATE INDEX ix_hostel_campus_id ON hostel.hostel (campus_id);

CREATE INDEX ix_hostel_building_id ON hostel.hostel (building_id);

CREATE INDEX ix_hostel_warden_staff_id ON hostel.hostel (warden_staff_id);

-- -----------------------------------------------------------------------------
-- hostel_room — a room of a hostel
-- -----------------------------------------------------------------------------
CREATE TABLE hostel.hostel_room (
    hostel_room_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    hostel_id uuid NOT NULL REFERENCES hostel.hostel (hostel_id),
    room_no varchar(20) NOT NULL,
    floor_no smallint NOT NULL DEFAULT 0,
    room_type varchar(20) NOT NULL,
    bed_count smallint NOT NULL,
    has_attached_bath boolean NOT NULL DEFAULT false,
    has_air_conditioning boolean NOT NULL DEFAULT false,
    is_active boolean NOT NULL DEFAULT true,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_hostel_room_hostel_room_no UNIQUE (hostel_id, room_no),
    CONSTRAINT ck_hostel_room_type CHECK (
        room_type IN (
            'single',
            'double',
            'triple',
            'quad',
            'dormitory'
        )
    ),
    CONSTRAINT ck_hostel_room_bed_count CHECK (bed_count BETWEEN 1 AND 24),
    CONSTRAINT ck_hostel_room_floor CHECK (floor_no BETWEEN -2 AND 50)
);

COMMENT ON TABLE hostel.hostel_room IS 'Room of a hostel with its type and planned number of beds.';

COMMENT ON COLUMN hostel.hostel_room.bed_count IS 'Planned beds in the room; the number of bed rows may not exceed it (trg_bed_room_capacity).';

CREATE INDEX ix_hostel_room_hostel_id ON hostel.hostel_room (hostel_id);

-- -----------------------------------------------------------------------------
-- bed — an allocatable bed in a room
-- -----------------------------------------------------------------------------
CREATE TABLE hostel.bed (
    bed_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    hostel_room_id uuid NOT NULL REFERENCES hostel.hostel_room (hostel_room_id) ON DELETE CASCADE,
    bed_code varchar(10) NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'available',
    has_study_desk boolean NOT NULL DEFAULT true,
    has_locker boolean NOT NULL DEFAULT true,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_bed_room_bed_code UNIQUE (hostel_room_id, bed_code),
    CONSTRAINT ck_bed_status CHECK (
        status IN (
            'available',
            'maintenance',
            'retired'
        )
    )
);

COMMENT ON TABLE hostel.bed IS 'Bed in a hostel room. Whether it is occupied comes from bed_allocation, not from a stored flag.';

COMMENT ON COLUMN hostel.bed.bed_code IS 'Bed label within the room (A, B, C …); the bed map shows room_no-bed_code.';

COMMENT ON COLUMN hostel.bed.status IS 'Physical availability: available, maintenance (temporarily unusable) or retired. Only available beds can be allocated.';

-- -----------------------------------------------------------------------------
-- bed_allocation — a student's stay in a bed for a period
-- -----------------------------------------------------------------------------
CREATE TABLE hostel.bed_allocation (
    bed_allocation_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    bed_id uuid NOT NULL REFERENCES hostel.bed (bed_id),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    start_date date NOT NULL,
    end_date date,
    stay daterange GENERATED ALWAYS AS (
        daterange (start_date, end_date, '[]')
    ) STORED,
    status hostel.allocation_status NOT NULL DEFAULT 'reserved',
    checked_in_at timestamptz,
    checked_out_at timestamptz,
    allocated_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_bed_allocation_dates CHECK (
        end_date IS NULL
        OR end_date >= start_date
    ),
    CONSTRAINT ck_bed_allocation_checked_in CHECK (
        status NOT IN ('active', 'ended')
        OR checked_in_at IS NOT NULL
    ),
    CONSTRAINT ck_bed_allocation_ended CHECK (
        status <> 'ended'
        OR (
            end_date IS NOT NULL
            AND checked_out_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_bed_allocation_checkout CHECK (
        checked_out_at IS NULL
        OR checked_out_at >= checked_in_at
    ),
    CONSTRAINT ex_bed_allocation_bed_overlap EXCLUDE USING gist (
        bed_id
        WITH
            =,
            stay
        WITH
            &&
    )
    WHERE (
            status IN ('reserved', 'active')
        ),
        CONSTRAINT ex_bed_allocation_student_overlap EXCLUDE USING gist (
            student_id
            WITH
                =,
                stay
            WITH
                &&
        )
    WHERE (
            status IN ('reserved', 'active')
        )
);

COMMENT ON TABLE hostel.bed_allocation IS 'Allocation of a bed to a student for a period of an academic year. A bed is never double-booked and a student never holds two beds for overlapping periods.';

COMMENT ON COLUMN hostel.bed_allocation.stay IS 'Generated [start_date, end_date] range (open-ended while end_date is NULL) used by both overlap exclusions.';

COMMENT ON COLUMN hostel.bed_allocation.status IS 'reserved -> active (checked_in_at set) -> ended (end_date and checked_out_at set); cancelled before check-in. Only reserved and active rows hold the bed.';

COMMENT ON COLUMN hostel.bed_allocation.allocated_by_user_id IS 'Warden or administrator who made the allocation.';

CREATE INDEX ix_bed_allocation_bed_id ON hostel.bed_allocation (bed_id);

CREATE INDEX ix_bed_allocation_student_id ON hostel.bed_allocation (student_id);

CREATE INDEX ix_bed_allocation_academic_year_id ON hostel.bed_allocation (academic_year_id);

CREATE INDEX ix_bed_allocation_allocated_by_user_id ON hostel.bed_allocation (allocated_by_user_id);

-- -----------------------------------------------------------------------------
-- outpass — permission for a boarder to leave the hostel
-- -----------------------------------------------------------------------------
CREATE TABLE hostel.outpass (
    outpass_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    outpass_no varchar(20) NOT NULL,
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    hostel_id uuid NOT NULL REFERENCES hostel.hostel (hostel_id),
    outpass_type varchar(20) NOT NULL,
    reason text NOT NULL,
    destination text NOT NULL,
    escort_name text,
    escort_phone core.phone,
    planned_out_at timestamptz NOT NULL,
    expected_return_at timestamptz NOT NULL,
    period tstzrange GENERATED ALWAYS AS (
        tstzrange (
            planned_out_at,
            expected_return_at,
            '[)'
        )
    ) STORED,
    status hostel.outpass_status NOT NULL DEFAULT 'requested',
    requested_at timestamptz NOT NULL DEFAULT now(),
    requested_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    has_guardian_consent boolean NOT NULL DEFAULT false,
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_at timestamptz,
    rejection_reason text,
    checked_out_at timestamptz,
    checked_out_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    returned_at timestamptz,
    is_late_return boolean GENERATED ALWAYS AS (
        returned_at > expected_return_at
    ) STORED,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_outpass_outpass_no UNIQUE (outpass_no),
    CONSTRAINT ck_outpass_type CHECK (
        outpass_type IN (
            'day_out',
            'overnight',
            'weekend',
            'home_leave',
            'medical'
        )
    ),
    CONSTRAINT ck_outpass_period CHECK (
        expected_return_at > planned_out_at
    ),
    CONSTRAINT ck_outpass_approved CHECK (
        status NOT IN (
            'approved',
            'checked_out',
            'returned'
        )
        OR (
            approved_by_user_id IS NOT NULL
            AND approved_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_outpass_rejected CHECK (
        status <> 'rejected'
        OR rejection_reason IS NOT NULL
    ),
    CONSTRAINT ck_outpass_consent CHECK (
        status NOT IN (
            'approved',
            'checked_out',
            'returned'
        )
        OR has_guardian_consent
        OR outpass_type = 'medical'
    ),
    CONSTRAINT ck_outpass_checked_out CHECK (
        status NOT IN ('checked_out', 'returned')
        OR checked_out_at IS NOT NULL
    ),
    CONSTRAINT ck_outpass_returned CHECK (
        (status = 'returned') = (returned_at IS NOT NULL)
    ),
    CONSTRAINT ck_outpass_return_after_out CHECK (
        returned_at IS NULL
        OR returned_at >= checked_out_at
    ),
    CONSTRAINT ex_outpass_student_overlap EXCLUDE USING gist (
        student_id
        WITH
            =,
            period
        WITH
            &&
    )
    WHERE (
            status IN (
                'requested',
                'approved',
                'checked_out'
            )
        )
);

COMMENT ON TABLE hostel.outpass IS 'Leave permission for a boarder: requested by the student or guardian, approved by the warden, then checked out and back in at the hostel gate.';

COMMENT ON COLUMN hostel.outpass.outpass_no IS 'Human-readable pass number printed on the gate slip (OP-2026-0001).';

COMMENT ON COLUMN hostel.outpass.period IS 'Generated [planned_out_at, expected_return_at) range; a student cannot have two live outpasses that overlap (ex_outpass_student_overlap).';

COMMENT ON COLUMN hostel.outpass.status IS 'requested -> approved | rejected | cancelled; approved -> checked_out | cancelled; checked_out -> returned. Transitions are enforced by trg_outpass_workflow.';

COMMENT ON COLUMN hostel.outpass.requested_by_user_id IS 'Student or guardian login that raised the request.';

COMMENT ON COLUMN hostel.outpass.has_guardian_consent IS 'Guardian confirmed the leave (portal or call); required before approval except for medical outpasses.';

COMMENT ON COLUMN hostel.outpass.approved_by_user_id IS 'Warden (or deputy) who approved or rejected the request.';

COMMENT ON COLUMN hostel.outpass.checked_out_by_user_id IS 'User who recorded the check-out at the gate (the warden in the demo; requires hostel.allocation.manage).';

COMMENT ON COLUMN hostel.outpass.is_late_return IS 'Generated: true when the student returned after expected_return_at.';

CREATE INDEX ix_outpass_student_id ON hostel.outpass (student_id);

CREATE INDEX ix_outpass_hostel_id ON hostel.outpass (hostel_id, status);

CREATE INDEX ix_outpass_requested_by_user_id ON hostel.outpass (requested_by_user_id);

CREATE INDEX ix_outpass_approved_by_user_id ON hostel.outpass (approved_by_user_id);

CREATE INDEX ix_outpass_checked_out_by_user_id ON hostel.outpass (checked_out_by_user_id);

-- -----------------------------------------------------------------------------
-- mess_menu — boarders' fixed weekly mess plan
-- -----------------------------------------------------------------------------
CREATE TABLE hostel.mess_menu (
    mess_menu_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    hostel_id uuid NOT NULL REFERENCES hostel.hostel (hostel_id),
    day_of_week core.day_of_week NOT NULL,
    meal varchar(20) NOT NULL,
    menu_items text NOT NULL,
    vegetarian_option text,
    allergen_notes text,
    serving_start_time time NOT NULL,
    serving_end_time time NOT NULL,
    valid_from date NOT NULL,
    valid_to date,
    validity daterange GENERATED ALWAYS AS (
        daterange (valid_from, valid_to, '[]')
    ) STORED,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_mess_menu_meal CHECK (
        meal IN (
            'breakfast',
            'lunch',
            'snacks',
            'dinner'
        )
    ),
    CONSTRAINT ck_mess_menu_serving CHECK (
        serving_end_time > serving_start_time
    ),
    CONSTRAINT ck_mess_menu_validity CHECK (
        valid_to IS NULL
        OR valid_to >= valid_from
    ),
    CONSTRAINT ex_mess_menu_slot_overlap EXCLUDE USING gist (
        hostel_id
        WITH
            =,
            day_of_week
        WITH
            =,
            meal
        WITH
            =,
            validity
        WITH
            &&
    )
);

COMMENT ON TABLE hostel.mess_menu IS 'Boarders'' fixed weekly mess plan: what is served at each meal of each weekday in a hostel, for a validity period. Pay-per-item cafeterias are canteen.* instead.';

COMMENT ON COLUMN hostel.mess_menu.day_of_week IS 'ISO weekday, 1 = Monday.';

COMMENT ON COLUMN hostel.mess_menu.allergen_notes IS 'Allergens present (nuts, gluten, dairy …), cross-checked against health.medical_profile of boarders.';

COMMENT ON COLUMN hostel.mess_menu.validity IS 'Generated [valid_from, valid_to] range; one menu per hostel, weekday and meal at any date (ex_mess_menu_slot_overlap).';

CREATE INDEX ix_mess_menu_hostel_id ON hostel.mess_menu (hostel_id);

-- =============================================================================
-- Module functions and triggers
-- =============================================================================

-- A room never has more bed rows than its planned bed_count.
CREATE FUNCTION hostel.tg_bed_room_capacity() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_planned smallint;
    v_beds    int;
BEGIN
    SELECT bed_count INTO v_planned FROM hostel.hostel_room WHERE hostel_room_id = NEW.hostel_room_id;
    SELECT count(*) INTO v_beds
      FROM hostel.bed
     WHERE hostel_room_id = NEW.hostel_room_id
       AND status <> 'retired'
       AND bed_id <> NEW.bed_id;
    IF NEW.status <> 'retired' AND v_beds >= v_planned THEN
        RAISE EXCEPTION 'Room % already has % of % planned beds', NEW.hostel_room_id, v_beds, v_planned
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION hostel.tg_bed_room_capacity () IS 'BEFORE INSERT/UPDATE on bed: the non-retired beds of a room may not exceed hostel_room.bed_count.';

CREATE TRIGGER trg_bed_room_capacity
    BEFORE INSERT OR UPDATE OF hostel_room_id, status ON hostel.bed
    FOR EACH ROW EXECUTE FUNCTION hostel.tg_bed_room_capacity();

-- A bed must be available, and boys or girls hostels accept only students of that gender.
CREATE FUNCTION hostel.tg_bed_allocation_rules() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_bed_status  varchar(20);
    v_policy      hostel.gender_policy;
    v_gender      text;
BEGIN
    IF NEW.status NOT IN ('reserved', 'active') THEN
        RETURN NEW;
    END IF;
    SELECT b.status, h.gender_policy
      INTO v_bed_status, v_policy
      FROM hostel.bed b
      JOIN hostel.hostel_room r ON r.hostel_room_id = b.hostel_room_id
      JOIN hostel.hostel h ON h.hostel_id = r.hostel_id
     WHERE b.bed_id = NEW.bed_id;
    IF v_bed_status <> 'available' THEN
        RAISE EXCEPTION 'Bed % is % and cannot be allocated', NEW.bed_id, v_bed_status
            USING ERRCODE = 'check_violation';
    END IF;
    SELECT p.gender_code INTO v_gender
      FROM sis.student s
      JOIN people.person p ON p.person_id = s.person_id
     WHERE s.student_id = NEW.student_id;
    IF (v_policy = 'boys' AND v_gender IS DISTINCT FROM 'male')
       OR (v_policy = 'girls' AND v_gender IS DISTINCT FROM 'female') THEN
        RAISE EXCEPTION 'Student % (gender %) cannot be allocated in a % hostel', NEW.student_id, coalesce(v_gender, 'unknown'), v_policy
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION hostel.tg_bed_allocation_rules () IS 'BEFORE INSERT/UPDATE on bed_allocation: the bed must be available and the student''s gender must fit the hostel gender_policy.';

CREATE TRIGGER trg_bed_allocation_rules
    BEFORE INSERT OR UPDATE OF bed_id, student_id, status ON hostel.bed_allocation
    FOR EACH ROW EXECUTE FUNCTION hostel.tg_bed_allocation_rules();

-- Outpass status transitions, and only current boarders of the hostel may request one.
CREATE FUNCTION hostel.tg_outpass_workflow() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NOT EXISTS (
            SELECT 1
              FROM hostel.bed_allocation a
              JOIN hostel.bed b ON b.bed_id = a.bed_id
              JOIN hostel.hostel_room r ON r.hostel_room_id = b.hostel_room_id
             WHERE a.student_id = NEW.student_id
               AND r.hostel_id = NEW.hostel_id
               AND a.status = 'active'
               AND a.stay @> (NEW.planned_out_at AT TIME ZONE 'UTC')::date) THEN
            RAISE EXCEPTION 'Student % has no active bed allocation in hostel % on the outpass date', NEW.student_id, NEW.hostel_id
                USING ERRCODE = 'check_violation';
        END IF;
        RETURN NEW;
    END IF;
    IF NEW.status = OLD.status THEN
        RETURN NEW;
    END IF;
    IF NOT ((OLD.status = 'requested'   AND NEW.status IN ('approved', 'rejected', 'cancelled'))
         OR (OLD.status = 'approved'    AND NEW.status IN ('checked_out', 'cancelled'))
         OR (OLD.status = 'checked_out' AND NEW.status = 'returned')) THEN
        RAISE EXCEPTION 'Outpass % cannot move from % to %', OLD.outpass_no, OLD.status, NEW.status
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.status IN ('approved', 'rejected') THEN
        NEW.approved_at := coalesce(NEW.approved_at, now());
        NEW.approved_by_user_id := coalesce(NEW.approved_by_user_id, core.fn_current_user_id());
    ELSIF NEW.status = 'checked_out' THEN
        NEW.checked_out_at := coalesce(NEW.checked_out_at, now());
        NEW.checked_out_by_user_id := coalesce(NEW.checked_out_by_user_id, core.fn_current_user_id());
    ELSIF NEW.status = 'returned' THEN
        NEW.returned_at := coalesce(NEW.returned_at, now());
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION hostel.tg_outpass_workflow () IS 'BEFORE INSERT/UPDATE on outpass: on insert the student must hold an active bed in the hostel; on update only the documented status transitions are allowed and the approval, gate and return stamps are filled in.';

CREATE TRIGGER trg_outpass_workflow
    BEFORE INSERT OR UPDATE OF status ON hostel.outpass
    FOR EACH ROW EXECUTE FUNCTION hostel.tg_outpass_workflow();

-- =============================================================================
-- 26 · inventory — item catalogue, stock ledger, purchase orders, fixed assets
-- Module doc: docs/modules/26-inventory.md
-- Depends on: core (campus, room, vendor), people (person), iam (app_user).
-- Stock is an append-only ledger (stock_transaction) per store room. Every row
-- carries the running balance of its store (balance_after) and the trigger
-- refuses any movement that would take a store below zero. item.quantity_on_hand
-- is the organization-wide total kept in step by the same trigger.
-- Purchase orders run draft -> approved -> ordered -> partially_received ->
-- received; goods receipts are stock_transaction rows of type purchase_receipt
-- that point at the order line they fulfil.
-- Fixed assets (projectors, laptops …) are tracked one row per physical unit.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- item_category — admin-configurable item classification (lookup)
-- -----------------------------------------------------------------------------
CREATE TABLE inventory.item_category (
    item_category_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    is_consumable boolean NOT NULL DEFAULT true,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid
);

COMMENT ON TABLE inventory.item_category IS 'Lookup: item categories (stationery, cleaning, lab consumables, IT equipment, furniture …).';

COMMENT ON COLUMN inventory.item_category.is_consumable IS 'Default for new items: consumables are issued and used up; non-consumables are usually tracked as assets.';

-- -----------------------------------------------------------------------------
-- item — catalogue entry (stock-keeping unit)
-- -----------------------------------------------------------------------------
CREATE TABLE inventory.item (
    item_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    item_category_code core.code NOT NULL REFERENCES inventory.item_category (item_category_code) ON UPDATE CASCADE,
    sku varchar(30) NOT NULL,
    name text NOT NULL,
    description text,
    unit_of_measure varchar(20) NOT NULL DEFAULT 'each',
    is_consumable boolean NOT NULL DEFAULT true,
    is_asset boolean NOT NULL DEFAULT false,
    reorder_level numeric(12, 2) NOT NULL DEFAULT 0,
    reorder_quantity numeric(12, 2) NOT NULL DEFAULT 0,
    standard_cost_amount core.amount NOT NULL DEFAULT 0,
    preferred_vendor_id uuid REFERENCES core.vendor (vendor_id),
    quantity_on_hand numeric(12, 2) NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT uq_item_sku UNIQUE (sku),
    CONSTRAINT ck_item_unit_of_measure CHECK (
        unit_of_measure IN (
            'each',
            'box',
            'pack',
            'ream',
            'set',
            'pair',
            'roll',
            'litre',
            'kg',
            'metre'
        )
    ),
    CONSTRAINT ck_item_reorder CHECK (
        reorder_level >= 0
        AND reorder_quantity >= 0
    ),
    CONSTRAINT ck_item_quantity_on_hand CHECK (quantity_on_hand >= 0),
    CONSTRAINT ck_item_asset_not_consumable CHECK (
        NOT (
            is_asset
            AND is_consumable
        )
    )
);

COMMENT ON TABLE inventory.item IS 'Catalogue item (SKU) held in campus stores: consumables issued from stock, or asset types whose units are registered in inventory.asset. Soft-deleted.';

COMMENT ON COLUMN inventory.item.unit_of_measure IS 'Unit in which quantities are counted (each, box, ream, litre …).';

COMMENT ON COLUMN inventory.item.is_asset IS 'True for durable goods tracked unit by unit in inventory.asset (projectors, laptops); such items are never consumable.';

COMMENT ON COLUMN inventory.item.reorder_level IS 'When quantity_on_hand falls to or below this level the item appears on the reorder alert list.';

COMMENT ON COLUMN inventory.item.reorder_quantity IS 'Suggested quantity for the next purchase order line.';

COMMENT ON COLUMN inventory.item.standard_cost_amount IS 'Planned unit cost used to value issues and price new order lines.';

COMMENT ON COLUMN inventory.item.preferred_vendor_id IS 'Default supplier proposed when raising a purchase order for the item.';

COMMENT ON COLUMN inventory.item.quantity_on_hand IS 'Organization-wide stock in unit_of_measure; maintained only by trg_stock_transaction_post (never negative).';

CREATE INDEX ix_item_item_category_code ON inventory.item (item_category_code);

CREATE INDEX ix_item_preferred_vendor_id ON inventory.item (preferred_vendor_id);

CREATE INDEX ix_item_reorder ON inventory.item (item_id)
WHERE
    deleted_at IS NULL
    AND quantity_on_hand <= reorder_level;

-- -----------------------------------------------------------------------------
-- purchase_order — order to a vendor, with approval
-- -----------------------------------------------------------------------------
CREATE TABLE inventory.purchase_order (
    purchase_order_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    po_no varchar(20) NOT NULL,
    vendor_id uuid NOT NULL REFERENCES core.vendor (vendor_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    delivery_room_id uuid REFERENCES core.room (room_id),
    status inventory.po_status NOT NULL DEFAULT 'draft',
    order_date date NOT NULL DEFAULT current_date,
    expected_delivery_on date,
    requested_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    approved_at timestamptz,
    ordered_at timestamptz,
    subtotal_amount core.amount NOT NULL DEFAULT 0,
    tax_amount core.amount NOT NULL DEFAULT 0,
    total_amount numeric(12, 2) GENERATED ALWAYS AS (subtotal_amount + tax_amount) STORED,
    payment_terms text,
    cancelled_reason text,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_purchase_order_po_no UNIQUE (po_no),
    CONSTRAINT ck_purchase_order_delivery CHECK (
        expected_delivery_on IS NULL
        OR expected_delivery_on >= order_date
    ),
    CONSTRAINT ck_purchase_order_approved CHECK (
        status NOT IN (
            'approved',
            'ordered',
            'partially_received',
            'received'
        )
        OR (
            approved_by_user_id IS NOT NULL
            AND approved_at IS NOT NULL
        )
    ),
    CONSTRAINT ck_purchase_order_ordered CHECK (
        status NOT IN (
            'ordered',
            'partially_received',
            'received'
        )
        OR ordered_at IS NOT NULL
    ),
    CONSTRAINT ck_purchase_order_segregation CHECK (
        approved_by_user_id IS DISTINCT FROM requested_by_user_id
        OR approved_by_user_id IS NULL
    ),
    CONSTRAINT ck_purchase_order_cancelled CHECK (
        status <> 'cancelled'
        OR cancelled_reason IS NOT NULL
    )
);

COMMENT ON TABLE inventory.purchase_order IS 'Purchase order to a vendor for delivery to a campus store; approved by someone other than the requester, then sent and received in one or more goods receipts.';

COMMENT ON COLUMN inventory.purchase_order.status IS 'draft -> approved -> ordered -> partially_received -> received, or cancelled. The two receiving states are set by goods receipts (trg_stock_transaction_post).';

COMMENT ON COLUMN inventory.purchase_order.delivery_room_id IS 'Store room the goods are delivered to (normally the campus Main Store).';

COMMENT ON COLUMN inventory.purchase_order.approved_by_user_id IS 'Approver holding inventory.purchase_order.approve (principal, org admin); must differ from requested_by_user_id (ck_purchase_order_segregation).';

COMMENT ON COLUMN inventory.purchase_order.subtotal_amount IS 'Sum of line_amount over the lines, maintained by trg_purchase_order_line_rollup.';

COMMENT ON COLUMN inventory.purchase_order.tax_amount IS 'Sum of line tax (line_amount x tax_rate), maintained by trg_purchase_order_line_rollup.';

COMMENT ON COLUMN inventory.purchase_order.total_amount IS 'Generated: subtotal_amount + tax_amount.';

CREATE INDEX ix_purchase_order_vendor_id ON inventory.purchase_order (vendor_id);

CREATE INDEX ix_purchase_order_campus_id ON inventory.purchase_order (campus_id, status);

CREATE INDEX ix_purchase_order_delivery_room_id ON inventory.purchase_order (delivery_room_id);

CREATE INDEX ix_purchase_order_requested_by_user_id ON inventory.purchase_order (requested_by_user_id);

CREATE INDEX ix_purchase_order_approved_by_user_id ON inventory.purchase_order (approved_by_user_id);

-- -----------------------------------------------------------------------------
-- purchase_order_line — ordered item, price and quantity received so far
-- -----------------------------------------------------------------------------
CREATE TABLE inventory.purchase_order_line (
    purchase_order_line_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    purchase_order_id uuid NOT NULL REFERENCES inventory.purchase_order (purchase_order_id) ON DELETE CASCADE,
    line_no smallint NOT NULL,
    item_id uuid NOT NULL REFERENCES inventory.item (item_id),
    description text,
    quantity numeric(12, 2) NOT NULL,
    unit_price_amount core.amount NOT NULL,
    tax_rate core.percentage NOT NULL DEFAULT 0,
    line_amount numeric(12, 2) GENERATED ALWAYS AS (
        round(
            quantity * unit_price_amount,
            2
        )
    ) STORED,
    received_quantity numeric(12, 2) NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_purchase_order_line_line_no UNIQUE (purchase_order_id, line_no),
    CONSTRAINT uq_purchase_order_line_item UNIQUE (purchase_order_id, item_id),
    CONSTRAINT ck_purchase_order_line_quantity CHECK (quantity > 0),
    CONSTRAINT ck_purchase_order_line_received CHECK (
        received_quantity >= 0
        AND received_quantity <= quantity
    )
);

COMMENT ON TABLE inventory.purchase_order_line IS 'Line of a purchase order: item, quantity, unit price and tax rate, and how much has been received so far.';

COMMENT ON COLUMN inventory.purchase_order_line.line_amount IS 'Generated: quantity x unit_price_amount, rounded to cents, before tax.';

COMMENT ON COLUMN inventory.purchase_order_line.tax_rate IS 'Sales tax percentage applied to line_amount.';

COMMENT ON COLUMN inventory.purchase_order_line.received_quantity IS 'Quantity received through purchase_receipt stock transactions; never more than quantity.';

CREATE INDEX ix_purchase_order_line_item_id ON inventory.purchase_order_line (item_id);

-- -----------------------------------------------------------------------------
-- stock_transaction — append-only stock ledger per store room
-- -----------------------------------------------------------------------------
CREATE TABLE inventory.stock_transaction (
    stock_transaction_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    txn_no varchar(20) NOT NULL,
    item_id uuid NOT NULL REFERENCES inventory.item (item_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    room_id uuid NOT NULL REFERENCES core.room (room_id),
    to_room_id uuid REFERENCES core.room (room_id),
    txn_type inventory.stock_txn_type NOT NULL,
    quantity numeric(12, 2) NOT NULL,
    quantity_delta numeric(12, 2) GENERATED ALWAYS AS (
        CASE
            WHEN txn_type IN (
                'purchase_receipt',
                'return',
                'adjustment'
            ) THEN quantity
            ELSE - quantity
        END
    ) STORED,
    unit_cost_amount core.amount NOT NULL DEFAULT 0,
    total_cost_amount numeric(12, 2) GENERATED ALWAYS AS (
        round(
            abs(quantity) * unit_cost_amount,
            2
        )
    ) STORED,
    balance_after numeric(12, 2) NOT NULL DEFAULT 0,
    purchase_order_line_id uuid REFERENCES inventory.purchase_order_line (purchase_order_line_id),
    issued_to_person_id uuid REFERENCES people.person (person_id),
    reference_no varchar(40),
    reason text,
    txn_at timestamptz NOT NULL DEFAULT now(),
    performed_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_stock_transaction_txn_no UNIQUE (txn_no),
    CONSTRAINT ck_stock_transaction_quantity CHECK (
        quantity <> 0
        AND (
            txn_type = 'adjustment'
            OR quantity > 0
        )
    ),
    CONSTRAINT ck_stock_transaction_balance CHECK (balance_after >= 0),
    CONSTRAINT ck_stock_transaction_transfer CHECK (
        (txn_type = 'transfer') = (to_room_id IS NOT NULL)
        AND (
            to_room_id IS NULL
            OR to_room_id <> room_id
        )
    ),
    CONSTRAINT ck_stock_transaction_issue CHECK (
        txn_type <> 'issue'
        OR issued_to_person_id IS NOT NULL
    ),
    CONSTRAINT ck_stock_transaction_po_line CHECK (
        purchase_order_line_id IS NULL
        OR txn_type = 'purchase_receipt'
    ),
    CONSTRAINT ck_stock_transaction_reason CHECK (
        txn_type NOT IN ('adjustment', 'write_off')
        OR reason IS NOT NULL
    )
);

COMMENT ON TABLE inventory.stock_transaction IS 'Append-only stock ledger: every receipt, issue, return, adjustment, transfer and write-off of an item at a store room. Rows are never updated or deleted; mistakes are corrected with a compensating adjustment.';

COMMENT ON COLUMN inventory.stock_transaction.room_id IS 'Store room the movement happens at (the source store for transfers).';

COMMENT ON COLUMN inventory.stock_transaction.to_room_id IS 'Destination store room; required for, and only for, transfers.';

COMMENT ON COLUMN inventory.stock_transaction.quantity IS 'Quantity moved in item.unit_of_measure: positive for every type except adjustment, which is signed (+ found, - missing).';

COMMENT ON COLUMN inventory.stock_transaction.quantity_delta IS 'Generated signed effect on the store at room_id: + for purchase_receipt, return and adjustment; - for issue, transfer and write_off.';

COMMENT ON COLUMN inventory.stock_transaction.total_cost_amount IS 'Generated: |quantity| x unit_cost_amount.';

COMMENT ON COLUMN inventory.stock_transaction.balance_after IS 'Stock of the item at room_id after this movement, computed by trg_stock_transaction_balance; the CHECK rejects negative stock.';

COMMENT ON COLUMN inventory.stock_transaction.purchase_order_line_id IS 'Order line fulfilled by a purchase_receipt; the receipt raises its received_quantity.';

COMMENT ON COLUMN inventory.stock_transaction.issued_to_person_id IS 'Staff member or student who received the goods (required for issue).';

COMMENT ON COLUMN inventory.stock_transaction.performed_by_user_id IS 'Store keeper login that recorded the movement.';

CREATE INDEX ix_stock_transaction_item_id ON inventory.stock_transaction (item_id, room_id, txn_at);

CREATE INDEX ix_stock_transaction_campus_id ON inventory.stock_transaction (campus_id);

CREATE INDEX ix_stock_transaction_room_id ON inventory.stock_transaction (room_id);

CREATE INDEX ix_stock_transaction_to_room_id ON inventory.stock_transaction (to_room_id);

CREATE INDEX ix_stock_transaction_purchase_order_line_id ON inventory.stock_transaction (purchase_order_line_id);

CREATE INDEX ix_stock_transaction_issued_to_person_id ON inventory.stock_transaction (issued_to_person_id);

CREATE INDEX ix_stock_transaction_performed_by_user_id ON inventory.stock_transaction (performed_by_user_id);

-- -----------------------------------------------------------------------------
-- asset — one physical unit of a durable item (asset register)
-- -----------------------------------------------------------------------------
CREATE TABLE inventory.asset (
    asset_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    asset_tag varchar(30) NOT NULL,
    item_id uuid NOT NULL REFERENCES inventory.item (item_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    room_id uuid REFERENCES core.room (room_id),
    purchase_order_line_id uuid REFERENCES inventory.purchase_order_line (purchase_order_line_id),
    assigned_to_person_id uuid REFERENCES people.person (person_id),
    assigned_on date,
    serial_no varchar(60),
    model text,
    status inventory.asset_status NOT NULL DEFAULT 'in_store',
    condition varchar(20) NOT NULL DEFAULT 'good',
    acquired_on date NOT NULL,
    acquisition_cost_amount core.amount NOT NULL,
    useful_life_years smallint NOT NULL DEFAULT 5,
    salvage_value_amount core.amount NOT NULL DEFAULT 0,
    warranty_expiry_on date,
    disposed_on date,
    disposal_reason text,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    deleted_at timestamptz,
    CONSTRAINT uq_asset_asset_tag UNIQUE (asset_tag),
    CONSTRAINT uq_asset_item_serial_no UNIQUE (item_id, serial_no),
    CONSTRAINT ck_asset_condition CHECK (
        condition IN (
            'new',
            'good',
            'fair',
            'poor',
            'unserviceable'
        )
    ),
    CONSTRAINT ck_asset_located CHECK (
        status <> 'in_use'
        OR num_nonnulls (
            room_id,
            assigned_to_person_id
        ) >= 1
    ),
    CONSTRAINT ck_asset_assignment CHECK (
        (assigned_to_person_id IS NULL) = (assigned_on IS NULL)
    ),
    CONSTRAINT ck_asset_assigned_status CHECK (
        assigned_to_person_id IS NULL
        OR status IN ('in_use', 'under_repair')
    ),
    CONSTRAINT ck_asset_disposed CHECK (
        (status IN ('retired', 'lost')) = (disposed_on IS NOT NULL)
    ),
    CONSTRAINT ck_asset_disposed_after CHECK (
        disposed_on IS NULL
        OR disposed_on >= acquired_on
    ),
    CONSTRAINT ck_asset_salvage CHECK (
        salvage_value_amount <= acquisition_cost_amount
    ),
    CONSTRAINT ck_asset_useful_life CHECK (
        useful_life_years BETWEEN 1 AND 50
    )
);

COMMENT ON TABLE inventory.asset IS 'Fixed-asset register: one row per physical unit (projector, laptop, microscope) with tag, location, custodian, cost, warranty and lifecycle status. Soft-deleted.';

COMMENT ON COLUMN inventory.asset.asset_tag IS 'Barcode label fixed to the unit (GW-N-AST-0001).';

COMMENT ON COLUMN inventory.asset.room_id IS 'Room where the asset is installed or stored.';

COMMENT ON COLUMN inventory.asset.purchase_order_line_id IS 'Order line it was bought on, for warranty and audit trail.';

COMMENT ON COLUMN inventory.asset.assigned_to_person_id IS 'Custodian (staff member) the asset is issued to; assigned_on records since when.';

COMMENT ON COLUMN inventory.asset.status IS 'in_store, in_use, under_repair (set while an asset_maintenance job is in progress), retired or lost (both need disposed_on).';

COMMENT ON COLUMN inventory.asset.condition IS 'Physical condition from the last stock-take: new, good, fair, poor, unserviceable.';

COMMENT ON COLUMN inventory.asset.acquisition_cost_amount IS 'Purchase price including tax; basis for straight-line depreciation over useful_life_years down to salvage_value_amount.';

CREATE INDEX ix_asset_item_id ON inventory.asset (item_id);

CREATE INDEX ix_asset_campus_id ON inventory.asset (campus_id, status);

CREATE INDEX ix_asset_room_id ON inventory.asset (room_id);

CREATE INDEX ix_asset_purchase_order_line_id ON inventory.asset (purchase_order_line_id);

CREATE INDEX ix_asset_assigned_to_person_id ON inventory.asset (assigned_to_person_id);

-- -----------------------------------------------------------------------------
-- asset_maintenance — repair, service and calibration jobs on an asset
-- -----------------------------------------------------------------------------
CREATE TABLE inventory.asset_maintenance (
    asset_maintenance_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    asset_id uuid NOT NULL REFERENCES inventory.asset (asset_id),
    vendor_id uuid REFERENCES core.vendor (vendor_id),
    maintenance_type varchar(20) NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'scheduled',
    reported_on date NOT NULL,
    scheduled_on date,
    completed_on date,
    issue_description text NOT NULL,
    work_done text,
    cost_amount core.amount NOT NULL DEFAULT 0,
    is_under_warranty boolean NOT NULL DEFAULT false,
    reported_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_asset_maintenance_type CHECK (
        maintenance_type IN (
            'preventive',
            'repair',
            'calibration',
            'inspection',
            'warranty_claim'
        )
    ),
    CONSTRAINT ck_asset_maintenance_status CHECK (
        status IN (
            'scheduled',
            'in_progress',
            'completed',
            'cancelled'
        )
    ),
    CONSTRAINT ck_asset_maintenance_dates CHECK (
        (
            scheduled_on IS NULL
            OR scheduled_on >= reported_on
        )
        AND (
            completed_on IS NULL
            OR completed_on >= reported_on
        )
    ),
    CONSTRAINT ck_asset_maintenance_completed CHECK (
        (status = 'completed') = (completed_on IS NOT NULL)
    ),
    CONSTRAINT ck_asset_maintenance_warranty_cost CHECK (
        NOT is_under_warranty
        OR cost_amount = 0
    )
);

COMMENT ON TABLE inventory.asset_maintenance IS 'Maintenance job on an asset (preventive service, repair, calibration, warranty claim), in-house or by a vendor.';

COMMENT ON COLUMN inventory.asset_maintenance.status IS 'scheduled -> in_progress -> completed, or cancelled. While in_progress the asset is under_repair (trg_asset_maintenance_sync_status).';

COMMENT ON COLUMN inventory.asset_maintenance.is_under_warranty IS 'Repair covered by the vendor warranty; such jobs cost nothing (ck_asset_maintenance_warranty_cost).';

CREATE INDEX ix_asset_maintenance_asset_id ON inventory.asset_maintenance (asset_id);

CREATE INDEX ix_asset_maintenance_vendor_id ON inventory.asset_maintenance (vendor_id);

CREATE INDEX ix_asset_maintenance_reported_by_user_id ON inventory.asset_maintenance (reported_by_user_id);

CREATE UNIQUE INDEX uix_asset_maintenance_in_progress ON inventory.asset_maintenance (asset_id)
WHERE
    status = 'in_progress';

-- =============================================================================
-- Module functions and triggers
-- =============================================================================

-- Order lines can be changed only while the order is a draft; totals roll up to the order.
CREATE FUNCTION inventory.tg_purchase_order_line_rollup() RETURNS trigger
  LANGUAGE plpgsql
AS $$
DECLARE
  v_po_id   uuid := coalesce(NEW.purchase_order_id, OLD.purchase_order_id);
  v_status  inventory.po_status;
BEGIN
  SELECT status INTO v_status FROM inventory.purchase_order WHERE purchase_order_id = v_po_id;
  IF v_status IS NOT NULL AND v_status <> 'draft' THEN
      RAISE EXCEPTION 'Purchase order % is %; its lines can no longer be changed', v_po_id, v_status
          USING ERRCODE = 'check_violation';
  END IF;
  UPDATE inventory.purchase_order po
     SET subtotal_amount = t.subtotal,
         tax_amount      = t.tax
    FROM (SELECT coalesce(sum(line_amount), 0) AS subtotal,
                 coalesce(round(sum(line_amount * tax_rate / 100), 2), 0) AS tax
            FROM inventory.purchase_order_line
           WHERE purchase_order_id = v_po_id) t
   WHERE po.purchase_order_id = v_po_id;
  RETURN NULL;
END;
$$;

COMMENT ON FUNCTION inventory.tg_purchase_order_line_rollup () IS 'AFTER INSERT/UPDATE/DELETE on purchase_order_line: only draft orders can change; recomputes purchase_order.subtotal_amount and tax_amount.';

CREATE TRIGGER trg_purchase_order_line_rollup
  AFTER INSERT OR DELETE OR UPDATE OF item_id, quantity, unit_price_amount, tax_rate ON inventory.purchase_order_line
  FOR EACH ROW EXECUTE FUNCTION inventory.tg_purchase_order_line_rollup();

-- Running balance per store; stock can never go negative.
CREATE FUNCTION inventory.tg_stock_transaction_balance() RETURNS trigger
  LANGUAGE plpgsql
AS $$
DECLARE
  v_balance  numeric(12,2);
  v_delta    numeric(12,2);
  v_po_stat  inventory.po_status;
BEGIN
  -- a re-delivered row (same id, e.g. a seed re-run with ON CONFLICT DO NOTHING) is left to the primary key
  IF EXISTS (SELECT 1 FROM inventory.stock_transaction WHERE stock_transaction_id = NEW.stock_transaction_id) THEN
      RETURN NEW;
  END IF;
  -- serialize movements of the same item
  PERFORM 1 FROM inventory.item WHERE item_id = NEW.item_id FOR UPDATE;
  SELECT coalesce(sum(CASE WHEN st.room_id = NEW.room_id THEN st.quantity_delta ELSE st.quantity END), 0)
    INTO v_balance
    FROM inventory.stock_transaction st
   WHERE st.item_id = NEW.item_id
     AND (st.room_id = NEW.room_id OR (st.txn_type = 'transfer' AND st.to_room_id = NEW.room_id));
  v_delta := CASE WHEN NEW.txn_type IN ('purchase_receipt', 'return', 'adjustment') THEN NEW.quantity ELSE -NEW.quantity END;
  IF v_balance + v_delta < 0 THEN
      RAISE EXCEPTION 'Insufficient stock: item % has % at the store, % requested', NEW.item_id, v_balance, abs(v_delta)
          USING ERRCODE = 'check_violation';
  END IF;
  NEW.balance_after := v_balance + v_delta;
  IF NEW.purchase_order_line_id IS NOT NULL THEN
      SELECT po.status INTO v_po_stat
        FROM inventory.purchase_order_line pol
        JOIN inventory.purchase_order po ON po.purchase_order_id = pol.purchase_order_id
       WHERE pol.purchase_order_line_id = NEW.purchase_order_line_id
         AND pol.item_id = NEW.item_id;
      IF v_po_stat IS NULL THEN
          RAISE EXCEPTION 'Order line % is not for item %', NEW.purchase_order_line_id, NEW.item_id
              USING ERRCODE = 'check_violation';
      ELSIF v_po_stat NOT IN ('approved', 'ordered', 'partially_received') THEN
          RAISE EXCEPTION 'Goods cannot be received against a % purchase order', v_po_stat
              USING ERRCODE = 'check_violation';
      END IF;
  END IF;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION inventory.tg_stock_transaction_balance () IS 'BEFORE INSERT on stock_transaction: skips ids that already exist (idempotent re-runs), locks the item, computes the store balance after the movement into balance_after and rejects negative stock; receipts must match an open order line of the same item.';

CREATE TRIGGER trg_stock_transaction_balance
  BEFORE INSERT ON inventory.stock_transaction
  FOR EACH ROW EXECUTE FUNCTION inventory.tg_stock_transaction_balance();

-- Post the movement: organization-wide stock, order line receipt and order status.
CREATE FUNCTION inventory.tg_stock_transaction_post() RETURNS trigger
  LANGUAGE plpgsql
AS $$
DECLARE
  v_po_id uuid;
BEGIN
  IF NEW.txn_type <> 'transfer' THEN
      UPDATE inventory.item
         SET quantity_on_hand = quantity_on_hand + NEW.quantity_delta
       WHERE item_id = NEW.item_id;
  END IF;
  IF NEW.purchase_order_line_id IS NOT NULL THEN
      UPDATE inventory.purchase_order_line
         SET received_quantity = received_quantity + NEW.quantity
       WHERE purchase_order_line_id = NEW.purchase_order_line_id
      RETURNING purchase_order_id INTO v_po_id;
      UPDATE inventory.purchase_order po
         SET status = CASE WHEN NOT EXISTS (SELECT 1 FROM inventory.purchase_order_line l
                                             WHERE l.purchase_order_id = v_po_id
                                               AND l.received_quantity < l.quantity)
                           THEN 'received'::inventory.po_status
                           ELSE 'partially_received'::inventory.po_status END,
             ordered_at = coalesce(po.ordered_at, now())
       WHERE po.purchase_order_id = v_po_id;
  END IF;
  RETURN NULL;
END;
$$;

COMMENT ON FUNCTION inventory.tg_stock_transaction_post () IS 'AFTER INSERT on stock_transaction: adds quantity_delta to item.quantity_on_hand (transfers leave the total unchanged) and, for goods receipts, raises the order line''s received_quantity and moves the order to partially_received or received.';

CREATE TRIGGER trg_stock_transaction_post
  AFTER INSERT ON inventory.stock_transaction
  FOR EACH ROW EXECUTE FUNCTION inventory.tg_stock_transaction_post();

-- The ledger is append-only.
CREATE FUNCTION inventory.tg_stock_transaction_immutable() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Stock transactions are append-only; post a compensating adjustment instead'
      USING ERRCODE = 'restrict_violation';
END;
$$;

COMMENT ON FUNCTION inventory.tg_stock_transaction_immutable () IS 'BEFORE UPDATE/DELETE on stock_transaction: always fails, the ledger is never rewritten.';

CREATE TRIGGER trg_stock_transaction_immutable
  BEFORE UPDATE OR DELETE ON inventory.stock_transaction
  FOR EACH ROW EXECUTE FUNCTION inventory.tg_stock_transaction_immutable();

-- Assets must be units of an asset-type item.
CREATE FUNCTION inventory.tg_asset_item_check() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM inventory.item WHERE item_id = NEW.item_id AND is_asset) THEN
      RAISE EXCEPTION 'Item % is not an asset type (item.is_asset = false)', NEW.item_id
          USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION inventory.tg_asset_item_check () IS 'BEFORE INSERT/UPDATE OF item_id on asset: the item must have is_asset = true.';

CREATE TRIGGER trg_asset_item_check
  BEFORE INSERT OR UPDATE OF item_id ON inventory.asset
  FOR EACH ROW EXECUTE FUNCTION inventory.tg_asset_item_check();

-- Maintenance in progress puts the asset under repair; completion returns it to service.
CREATE FUNCTION inventory.tg_asset_maintenance_sync_status() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'in_progress' THEN
      UPDATE inventory.asset SET status = 'under_repair'
       WHERE asset_id = NEW.asset_id AND status IN ('in_use', 'in_store');
  ELSIF NEW.status IN ('completed', 'cancelled') AND TG_OP = 'UPDATE' AND OLD.status = 'in_progress' THEN
      UPDATE inventory.asset
         SET status = CASE WHEN assigned_to_person_id IS NOT NULL OR room_id IS NOT NULL
                           THEN 'in_use'::inventory.asset_status ELSE 'in_store'::inventory.asset_status END
       WHERE asset_id = NEW.asset_id AND status = 'under_repair';
  END IF;
  RETURN NULL;
END;
$$;

COMMENT ON FUNCTION inventory.tg_asset_maintenance_sync_status () IS 'AFTER INSERT/UPDATE OF status on asset_maintenance: in_progress sets the asset under_repair; completing or cancelling returns it to in_use (assigned or installed) or in_store.';

CREATE TRIGGER trg_asset_maintenance_sync_status
  AFTER INSERT OR UPDATE OF status ON inventory.asset_maintenance
  FOR EACH ROW EXECUTE FUNCTION inventory.tg_asset_maintenance_sync_status();

-- Reorder alerts for the store dashboard.
CREATE FUNCTION inventory.fn_reorder_alerts()
  RETURNS TABLE (item_id uuid, sku varchar, name text, quantity_on_hand numeric, reorder_level numeric, reorder_quantity numeric)
  LANGUAGE sql STABLE
AS $$
  SELECT i.item_id, i.sku, i.name, i.quantity_on_hand, i.reorder_level, i.reorder_quantity
    FROM inventory.item i
   WHERE i.deleted_at IS NULL
     AND i.is_active
     AND NOT i.is_asset
     AND i.quantity_on_hand <= i.reorder_level
   ORDER BY i.quantity_on_hand - i.reorder_level, i.name
$$;

COMMENT ON FUNCTION inventory.fn_reorder_alerts () IS 'Active consumable items at or below their reorder level, most urgent first.';

-- =============================================================================
-- 27 · health — medical profiles, immunizations, clinic visits, health checkups
-- Module doc: docs/modules/27-health.md
-- Depends on: core (campus, room), people (person), docs (file), hr (staff).
-- Every clinical column is SENSITIVE (docs/01-conventions.md §7.10): it is listed
-- in 97_db_roles_grants.sql and revoked from the reporting role.
-- Health data is kept per person (not per student) so staff, boarders and
-- visitors treated in the clinic share one model.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- medical_profile — one standing medical record per person (1:1)
-- -----------------------------------------------------------------------------
CREATE TABLE health.medical_profile (
    medical_profile_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    blood_group varchar(7),
    height_cm numeric(5, 1),
    weight_kg numeric(5, 1),
    allergies text,
    has_severe_allergy boolean NOT NULL DEFAULT false,
    chronic_conditions text,
    medications text,
    dietary_restrictions text,
    disability_notes text,
    emergency_care_plan text,
    primary_physician text,
    physician_phone core.phone,
    insurance_provider text,
    insurance_policy_no varchar(60),
    last_reviewed_on date,
    reviewed_by_staff_id uuid REFERENCES hr.staff (staff_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_medical_profile_person_id UNIQUE (person_id),
    CONSTRAINT ck_medical_profile_blood_group CHECK (
        blood_group IN (
            'A+',
            'A-',
            'B+',
            'B-',
            'AB+',
            'AB-',
            'O+',
            'O-',
            'unknown'
        )
    ),
    CONSTRAINT ck_medical_profile_height CHECK (height_cm BETWEEN 30 AND 250),
    CONSTRAINT ck_medical_profile_weight CHECK (weight_kg BETWEEN 1 AND 400),
    CONSTRAINT ck_medical_profile_severe_allergy CHECK (
        NOT has_severe_allergy
        OR allergies IS NOT NULL
    )
);

COMMENT ON TABLE health.medical_profile IS 'Standing medical record of a person (students, staff, boarders): blood group, allergies, conditions, medication, insurance. Exactly one row per person. SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.blood_group IS 'ABO/Rh blood group (A+, A-, B+, B-, AB+, AB-, O+, O-) or unknown. SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.height_cm IS 'Last known height in centimetres; refreshed automatically from the latest health_checkup (trg_health_checkup_sync_profile).';

COMMENT ON COLUMN health.medical_profile.weight_kg IS 'Last known weight in kilograms; refreshed automatically from the latest health_checkup.';

COMMENT ON COLUMN health.medical_profile.allergies IS 'Free-text allergy list (food, drug, environmental) with reaction notes. SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.has_severe_allergy IS 'True when an allergy can cause anaphylaxis; drives the red allergy banner on rosters, mess and clinic screens.';

COMMENT ON COLUMN health.medical_profile.chronic_conditions IS 'Long-term conditions (asthma, diabetes, epilepsy …). SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.medications IS 'Regular or emergency medication and where it is kept. SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.dietary_restrictions IS 'Medical or religious dietary needs, shared with mess and event catering.';

COMMENT ON COLUMN health.medical_profile.disability_notes IS 'Disabilities and accommodations required (exam extra time, ramp access …). SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.emergency_care_plan IS 'Step-by-step instructions for staff in a medical emergency (e.g. epinephrine use). SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.primary_physician IS 'Name and practice of the family doctor. SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.physician_phone IS 'Phone number of the family doctor. SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.insurance_provider IS 'Health insurer name. SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.insurance_policy_no IS 'Health insurance policy or member number. SENSITIVE.';

COMMENT ON COLUMN health.medical_profile.last_reviewed_on IS 'Date the profile was last confirmed with the person or guardian (annual review).';

COMMENT ON COLUMN health.medical_profile.reviewed_by_staff_id IS 'Nurse or staff member who performed the last review.';

CREATE INDEX ix_medical_profile_reviewed_by_staff_id ON health.medical_profile (reviewed_by_staff_id);

CREATE INDEX ix_medical_profile_severe_allergy ON health.medical_profile (person_id)
WHERE
    has_severe_allergy;

-- -----------------------------------------------------------------------------
-- immunization — vaccination history, one row per vaccine dose
-- -----------------------------------------------------------------------------
CREATE TABLE health.immunization (
    immunization_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    vaccine_name text NOT NULL,
    dose_no smallint NOT NULL DEFAULT 1,
    administered_on date NOT NULL,
    next_due_on date,
    provider text,
    batch_no varchar(40),
    file_id uuid REFERENCES docs.file (file_id),
    verified_by_staff_id uuid REFERENCES hr.staff (staff_id),
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_immunization_person_vaccine_dose UNIQUE (
        person_id,
        vaccine_name,
        dose_no
    ),
    CONSTRAINT ck_immunization_dose_no CHECK (dose_no BETWEEN 1 AND 20),
    CONSTRAINT ck_immunization_next_due CHECK (next_due_on > administered_on)
);

COMMENT ON TABLE health.immunization IS 'Vaccination history of a person: one row per vaccine dose, optionally backed by a scanned immunization card. SENSITIVE.';

COMMENT ON COLUMN health.immunization.vaccine_name IS 'Vaccine as written on the card (e.g. MMR, Tdap, Hepatitis B, Influenza).';

COMMENT ON COLUMN health.immunization.dose_no IS 'Dose number within the vaccine series (1 = first dose; boosters continue the count).';

COMMENT ON COLUMN health.immunization.next_due_on IS 'Date the next dose or booster is due; drives the immunization-due report and reminders.';

COMMENT ON COLUMN health.immunization.provider IS 'Clinic, hospital or doctor that administered the dose.';

COMMENT ON COLUMN health.immunization.file_id IS 'Scanned immunization card or certificate (docs.file).';

COMMENT ON COLUMN health.immunization.verified_by_staff_id IS 'Nurse who checked the record against the original card.';

CREATE INDEX ix_immunization_file_id ON health.immunization (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_immunization_verified_by_staff_id ON health.immunization (verified_by_staff_id)
WHERE
    verified_by_staff_id IS NOT NULL;

CREATE INDEX ix_immunization_next_due_on ON health.immunization (next_due_on)
WHERE
    next_due_on IS NOT NULL;

-- -----------------------------------------------------------------------------
-- clinic_visit — walk-in or referral to the campus clinic
-- -----------------------------------------------------------------------------
CREATE TABLE health.clinic_visit (
    clinic_visit_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    clinic_room_id uuid REFERENCES core.room (room_id),
    visit_at timestamptz NOT NULL DEFAULT now(),
    complaint text NOT NULL,
    temperature_c numeric(4, 1),
    pulse_bpm smallint,
    diagnosis text,
    treatment text,
    medication_given text,
    attended_by_staff_id uuid REFERENCES hr.staff (staff_id),
    outcome varchar(20),
    released_at timestamptz,
    guardian_notified_at timestamptz,
    follow_up_on date,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_clinic_visit_outcome CHECK (
        outcome IN (
            'returned_to_class',
            'sent_home',
            'referred',
            'hospital'
        )
    ),
    CONSTRAINT ck_clinic_visit_closed CHECK (
        (outcome IS NULL) = (released_at IS NULL)
    ),
    CONSTRAINT ck_clinic_visit_released CHECK (released_at >= visit_at),
    CONSTRAINT ck_clinic_visit_guardian_notified CHECK (
        guardian_notified_at >= visit_at
    ),
    CONSTRAINT ck_clinic_visit_temperature CHECK (
        temperature_c BETWEEN 30 AND 45
    ),
    CONSTRAINT ck_clinic_visit_pulse CHECK (pulse_bpm BETWEEN 20 AND 250)
);

COMMENT ON TABLE health.clinic_visit IS 'A visit to the campus clinic: complaint, vitals, diagnosis, treatment, medication given and outcome. Open while outcome is NULL. SENSITIVE.';

COMMENT ON COLUMN health.clinic_visit.clinic_room_id IS 'Clinic room where the person was seen (core.room of type clinic).';

COMMENT ON COLUMN health.clinic_visit.complaint IS 'Presenting complaint in the patient''s or teacher''s words. SENSITIVE.';

COMMENT ON COLUMN health.clinic_visit.temperature_c IS 'Body temperature in degrees Celsius at triage.';

COMMENT ON COLUMN health.clinic_visit.pulse_bpm IS 'Pulse in beats per minute at triage.';

COMMENT ON COLUMN health.clinic_visit.diagnosis IS 'Nurse or doctor assessment. SENSITIVE.';

COMMENT ON COLUMN health.clinic_visit.medication_given IS 'Medication administered in the clinic, with dose; requires guardian consent on file for minors. SENSITIVE.';

COMMENT ON COLUMN health.clinic_visit.outcome IS 'How the visit ended: returned_to_class, sent_home, referred (to a doctor) or hospital. NULL = person still in the clinic.';

COMMENT ON COLUMN health.clinic_visit.released_at IS 'When the person left the clinic; set together with outcome (ck_clinic_visit_closed).';

COMMENT ON COLUMN health.clinic_visit.guardian_notified_at IS 'When a guardian was informed (mandatory by policy for minors sent home or to hospital; enforced by the application).';

COMMENT ON COLUMN health.clinic_visit.follow_up_on IS 'Date the nurse wants to see the person again; listed on the clinic dashboard.';

CREATE INDEX ix_clinic_visit_person_id_visit_at ON health.clinic_visit (person_id, visit_at DESC);

CREATE INDEX ix_clinic_visit_campus_id_visit_at ON health.clinic_visit (campus_id, visit_at DESC);

CREATE INDEX ix_clinic_visit_clinic_room_id ON health.clinic_visit (clinic_room_id)
WHERE
    clinic_room_id IS NOT NULL;

CREATE INDEX ix_clinic_visit_attended_by_staff_id ON health.clinic_visit (attended_by_staff_id);

CREATE INDEX ix_clinic_visit_open ON health.clinic_visit (campus_id)
WHERE
    outcome IS NULL;

CREATE INDEX ix_clinic_visit_follow_up_on ON health.clinic_visit (follow_up_on)
WHERE
    follow_up_on IS NOT NULL;

-- -----------------------------------------------------------------------------
-- health_checkup — periodic screening (annual, dental, vision, hearing …)
-- -----------------------------------------------------------------------------
CREATE TABLE health.health_checkup (
    health_checkup_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    person_id uuid NOT NULL REFERENCES people.person (person_id),
    campus_id uuid REFERENCES core.campus (campus_id),
    checkup_date date NOT NULL,
    checkup_type varchar(20) NOT NULL DEFAULT 'annual',
    height_cm numeric(5, 1),
    weight_kg numeric(5, 1),
    bmi numeric(6, 2) GENERATED ALWAYS AS (
        round(
            weight_kg / nullif(
                (height_cm / 100) * (height_cm / 100),
                0
            ),
            2
        )
    ) STORED,
    vision_left varchar(10),
    vision_right varchar(10),
    hearing_notes text,
    dental_notes text,
    findings text,
    recommendations text,
    is_referral_needed boolean NOT NULL DEFAULT false,
    checked_by_staff_id uuid REFERENCES hr.staff (staff_id),
    examiner_name text,
    file_id uuid REFERENCES docs.file (file_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_health_checkup_person_date_type UNIQUE (
        person_id,
        checkup_date,
        checkup_type
    ),
    CONSTRAINT ck_health_checkup_type CHECK (
        checkup_type IN (
            'annual',
            'dental',
            'vision',
            'hearing',
            'sports_fitness',
            'other'
        )
    ),
    CONSTRAINT ck_health_checkup_height CHECK (height_cm BETWEEN 30 AND 250),
    CONSTRAINT ck_health_checkup_weight CHECK (weight_kg BETWEEN 1 AND 400),
    CONSTRAINT ck_health_checkup_examiner CHECK (
        num_nonnulls (
            checked_by_staff_id,
            examiner_name
        ) >= 1
    )
);

COMMENT ON TABLE health.health_checkup IS 'Periodic health screening of a person (annual physical, dental, vision, hearing, sports fitness) with measurements and findings. SENSITIVE.';

COMMENT ON COLUMN health.health_checkup.campus_id IS 'Campus where the screening drive took place (NULL = external clinic).';

COMMENT ON COLUMN health.health_checkup.checkup_type IS 'annual, dental, vision, hearing, sports_fitness or other. One checkup of a type per person per day.';

COMMENT ON COLUMN health.health_checkup.bmi IS 'Generated: body-mass index = weight_kg / (height_cm/100)^2, rounded to 2 decimals; NULL when either measurement is missing.';

COMMENT ON COLUMN health.health_checkup.vision_left IS 'Visual acuity of the left eye in Snellen notation (e.g. 6/6 or 20/20).';

COMMENT ON COLUMN health.health_checkup.vision_right IS 'Visual acuity of the right eye in Snellen notation.';

COMMENT ON COLUMN health.health_checkup.findings IS 'Clinical findings of the screening. SENSITIVE.';

COMMENT ON COLUMN health.health_checkup.is_referral_needed IS 'True when the examiner recommends a specialist visit; guardians are notified.';

COMMENT ON COLUMN health.health_checkup.checked_by_staff_id IS 'School nurse or doctor on staff who performed the checkup.';

COMMENT ON COLUMN health.health_checkup.examiner_name IS 'Visiting external examiner (optometrist, dentist …) when not a staff member; at least one examiner is required.';

COMMENT ON COLUMN health.health_checkup.file_id IS 'Optional scanned screening report.';

CREATE INDEX ix_health_checkup_campus_id_checkup_date ON health.health_checkup (campus_id, checkup_date);

CREATE INDEX ix_health_checkup_checked_by_staff_id ON health.health_checkup (checked_by_staff_id)
WHERE
    checked_by_staff_id IS NOT NULL;

CREATE INDEX ix_health_checkup_file_id ON health.health_checkup (file_id)
WHERE
    file_id IS NOT NULL;

CREATE INDEX ix_health_checkup_referral ON health.health_checkup (checkup_date)
WHERE
    is_referral_needed;

-- -----------------------------------------------------------------------------
-- Cross-row rule: latest checkup measurements refresh the medical profile
-- -----------------------------------------------------------------------------
CREATE FUNCTION health.tg_checkup_sync_profile() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.height_cm IS NULL AND NEW.weight_kg IS NULL THEN
        RETURN NULL;
    END IF;
    -- Only the most recent measured checkup of the person updates the profile.
    IF EXISTS (SELECT 1
               FROM health.health_checkup c
               WHERE c.person_id = NEW.person_id
                 AND c.health_checkup_id <> NEW.health_checkup_id
                 AND c.checkup_date > NEW.checkup_date
                 AND (c.height_cm IS NOT NULL OR c.weight_kg IS NOT NULL)) THEN
        RETURN NULL;
    END IF;
    UPDATE health.medical_profile mp
       SET height_cm = coalesce(NEW.height_cm, mp.height_cm),
           weight_kg = coalesce(NEW.weight_kg, mp.weight_kg)
     WHERE mp.person_id = NEW.person_id
       AND (mp.height_cm IS DISTINCT FROM coalesce(NEW.height_cm, mp.height_cm)
            OR mp.weight_kg IS DISTINCT FROM coalesce(NEW.weight_kg, mp.weight_kg));
    RETURN NULL;
END;
$$;

COMMENT ON FUNCTION health.tg_checkup_sync_profile () IS 'AFTER INSERT/UPDATE on health_checkup: copies height/weight of the most recent measured checkup into health.medical_profile.';

CREATE TRIGGER trg_health_checkup_sync_profile
    AFTER INSERT OR UPDATE OF height_cm, weight_kg, checkup_date ON health.health_checkup
    FOR EACH ROW EXECUTE FUNCTION health.tg_checkup_sync_profile();
-- =============================================================================
-- 28 · discipline — incidents, involved parties, disciplinary actions, merits
-- Module doc: docs/modules/28-discipline.md
-- Depends on: core (campus), iam (app_user), hr (staff), academic (academic_year,
-- section), sis (student, student_enrollment, house).
-- Shared ENUMs used: discipline.incident_status, discipline.party_role,
-- discipline.action_type (02_types.sql).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUM
-- -----------------------------------------------------------------------------
CREATE TYPE discipline.action_status AS ENUM ('pending', 'active', 'completed', 'revoked');

COMMENT ON TYPE discipline.action_status IS 'Lifecycle of a disciplinary action: pending (proposed, awaiting approval), active (in force), completed (served or held), revoked (withdrawn, e.g. on appeal).';

-- -----------------------------------------------------------------------------
-- incident_category (L) — admin-configurable incident types with default severity
-- -----------------------------------------------------------------------------
CREATE TABLE discipline.incident_category (
    incident_category_code core.code PRIMARY KEY,
    name text NOT NULL,
    description text,
    severity smallint NOT NULL DEFAULT 1,
    sort_order smallint NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_incident_category_severity CHECK (severity BETWEEN 1 AND 5)
);

COMMENT ON TABLE discipline.incident_category IS 'Lookup: kinds of disciplinary incident (bullying, late coming, uniform …) with a default severity.';

COMMENT ON COLUMN discipline.incident_category.severity IS 'Default severity 1 (minor) … 5 (critical); copied to incident.severity when an incident is logged.';

-- -----------------------------------------------------------------------------
-- incident — something that happened, reported by a staff user
-- -----------------------------------------------------------------------------
CREATE TABLE discipline.incident (
    incident_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    incident_no varchar(30) NOT NULL,
    campus_id uuid NOT NULL REFERENCES core.campus (campus_id),
    incident_category_code core.code NOT NULL REFERENCES discipline.incident_category (incident_category_code) ON UPDATE CASCADE,
    severity smallint NOT NULL DEFAULT 1,
    occurred_at timestamptz NOT NULL,
    location text,
    section_id uuid REFERENCES academic.section (section_id),
    description text NOT NULL,
    is_confidential boolean NOT NULL DEFAULT false,
    reported_by_user_id uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    reported_at timestamptz NOT NULL DEFAULT now(),
    status discipline.incident_status NOT NULL DEFAULT 'open',
    resolved_at timestamptz,
    resolution_summary text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_incident_incident_no UNIQUE (incident_no),
    CONSTRAINT ck_incident_severity CHECK (severity BETWEEN 1 AND 5),
    CONSTRAINT ck_incident_resolution CHECK (
        (
            status IN ('resolved', 'closed')
        ) = (
            resolved_at IS NOT NULL
            AND resolution_summary IS NOT NULL
        )
    ),
    CONSTRAINT ck_incident_resolved_after CHECK (resolved_at >= occurred_at)
);

COMMENT ON TABLE discipline.incident IS 'A disciplinary incident on a campus: what happened, where and when, who reported it, and how it was resolved. Students involved are in incident_party.';

COMMENT ON COLUMN discipline.incident.incident_no IS 'Human-readable reference, e.g. INC-2026-0001 (unique).';

COMMENT ON COLUMN discipline.incident.severity IS 'Actual severity 1 (minor) … 5 (critical); defaults from the category and may be raised or lowered by the reviewer.';

COMMENT ON COLUMN discipline.incident.location IS 'Free-text place (classroom, corridor, bus, online …).';

COMMENT ON COLUMN discipline.incident.section_id IS 'Optional class context (e.g. 7-B) used for class-teacher dashboards.';

COMMENT ON COLUMN discipline.incident.is_confidential IS 'Restricts visibility to principal, counsellor and the reporter (bullying, safeguarding).';

COMMENT ON COLUMN discipline.incident.status IS 'open → under_review → resolved → closed. resolved/closed require resolved_at and resolution_summary (ck_incident_resolution).';

COMMENT ON COLUMN discipline.incident.resolved_at IS 'When the incident was resolved; set when status becomes resolved.';

CREATE INDEX ix_incident_campus_id_occurred_at ON discipline.incident (campus_id, occurred_at DESC);

CREATE INDEX ix_incident_incident_category_code ON discipline.incident (incident_category_code);

CREATE INDEX ix_incident_section_id ON discipline.incident (section_id)
WHERE
    section_id IS NOT NULL;

CREATE INDEX ix_incident_reported_by_user_id ON discipline.incident (reported_by_user_id);

CREATE INDEX ix_incident_open ON discipline.incident (campus_id, status)
WHERE
    status IN ('open', 'under_review');

-- -----------------------------------------------------------------------------
-- incident_party — students involved and their role
-- -----------------------------------------------------------------------------
CREATE TABLE discipline.incident_party (
    incident_party_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    incident_id uuid NOT NULL REFERENCES discipline.incident (incident_id) ON DELETE CASCADE,
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    party_role discipline.party_role NOT NULL,
    statement text,
    statement_recorded_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT uq_incident_party_incident_student_role UNIQUE (
        incident_id,
        student_id,
        party_role
    ),
    CONSTRAINT ck_incident_party_statement CHECK (
        statement_recorded_at IS NULL
        OR statement IS NOT NULL
    )
);

COMMENT ON TABLE discipline.incident_party IS 'A student involved in an incident as offender, victim or witness, with their statement. A student may hold two roles in one incident (e.g. mutual fight).';

COMMENT ON COLUMN discipline.incident_party.party_role IS 'offender, victim or witness. Punitive actions may only target offenders (trg_disciplinary_action_party_role).';

COMMENT ON COLUMN discipline.incident_party.statement IS 'Written or transcribed statement of the student.';

COMMENT ON COLUMN discipline.incident_party.statement_recorded_at IS 'When the statement was taken.';

CREATE INDEX ix_incident_party_student_id ON discipline.incident_party (student_id);

-- -----------------------------------------------------------------------------
-- disciplinary_action — consequence issued to an involved party
-- -----------------------------------------------------------------------------
CREATE TABLE discipline.disciplinary_action (
    disciplinary_action_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    incident_party_id uuid NOT NULL REFERENCES discipline.incident_party (incident_party_id),
    action_type discipline.action_type NOT NULL,
    start_date date NOT NULL DEFAULT current_date,
    end_date date,
    details text,
    issued_by_user_id uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    issued_at timestamptz NOT NULL DEFAULT now(),
    guardian_informed_at timestamptz,
    status discipline.action_status NOT NULL DEFAULT 'active',
    revoked_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_disciplinary_action_dates CHECK (end_date >= start_date),
    CONSTRAINT ck_disciplinary_action_period CHECK (
        action_type NOT IN (
            'detention',
            'suspension',
            'community_service'
        )
        OR end_date IS NOT NULL
    ),
    CONSTRAINT ck_disciplinary_action_guardian CHECK (
        action_type NOT IN ('suspension', 'expulsion')
        OR status IN ('pending', 'revoked')
        OR guardian_informed_at IS NOT NULL
    ),
    CONSTRAINT ck_disciplinary_action_revoked CHECK (
        (status = 'revoked') = (revoked_reason IS NOT NULL)
    )
);

COMMENT ON TABLE discipline.disciplinary_action IS 'A consequence (warning, detention, suspension, counselling, parent meeting …) issued to a party of an incident.';

COMMENT ON COLUMN discipline.disciplinary_action.action_type IS 'Shared ENUM discipline.action_type. Only counselling and parent_meeting may target victims or witnesses.';

COMMENT ON COLUMN discipline.disciplinary_action.start_date IS 'First day the action applies (issue date for a warning, meeting date for a parent meeting).';

COMMENT ON COLUMN discipline.disciplinary_action.end_date IS 'Last day (inclusive); required for detention, suspension and community_service.';

COMMENT ON COLUMN discipline.disciplinary_action.guardian_informed_at IS 'When the guardian was informed; mandatory for an active or completed suspension or expulsion.';

COMMENT ON COLUMN discipline.disciplinary_action.status IS 'Module ENUM discipline.action_status: pending → active → completed, or revoked (needs revoked_reason).';

COMMENT ON COLUMN discipline.disciplinary_action.revoked_reason IS 'Why the action was withdrawn (appeal upheld, error); set only when status = revoked.';

CREATE INDEX ix_disciplinary_action_incident_party_id ON discipline.disciplinary_action (incident_party_id);

CREATE INDEX ix_disciplinary_action_issued_by_user_id ON discipline.disciplinary_action (issued_by_user_id);

CREATE INDEX ix_disciplinary_action_in_force ON discipline.disciplinary_action (
    action_type,
    start_date,
    end_date
)
WHERE
    status = 'active';

-- -----------------------------------------------------------------------------
-- merit_record — merit (positive) and demerit (negative) points
-- -----------------------------------------------------------------------------
CREATE TABLE discipline.merit_record (
    merit_record_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    student_id uuid NOT NULL REFERENCES sis.student (student_id),
    academic_year_id uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    awarded_by_staff_id uuid NOT NULL REFERENCES hr.staff (staff_id),
    awarded_on date NOT NULL DEFAULT current_date,
    points smallint NOT NULL,
    category varchar(30) NOT NULL,
    reason text NOT NULL,
    incident_id uuid REFERENCES discipline.incident (incident_id),
    is_visible_to_guardian boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_merit_record_points CHECK (
        points <> 0
        AND points BETWEEN -100 AND 100
    ),
    CONSTRAINT ck_merit_record_category CHECK (
        category IN (
            'academic',
            'sports',
            'arts',
            'leadership',
            'community_service',
            'conduct',
            'attendance',
            'other'
        )
    )
);

COMMENT ON TABLE discipline.merit_record IS 'Merit and demerit points awarded to a student; the yearly sum feeds house points and conduct grades.';

COMMENT ON COLUMN discipline.merit_record.points IS 'Signed points: positive = merit, negative = demerit; never zero, range -100 … 100.';

COMMENT ON COLUMN discipline.merit_record.category IS 'academic, sports, arts, leadership, community_service, conduct, attendance or other.';

COMMENT ON COLUMN discipline.merit_record.incident_id IS 'Incident a demerit stems from (optional).';

COMMENT ON COLUMN discipline.merit_record.is_visible_to_guardian IS 'False hides the entry from the guardian portal (e.g. while an appeal is pending).';

CREATE INDEX ix_merit_record_student_id_awarded_on ON discipline.merit_record (student_id, awarded_on DESC);

CREATE INDEX ix_merit_record_academic_year_id ON discipline.merit_record (academic_year_id);

CREATE INDEX ix_merit_record_awarded_by_staff_id ON discipline.merit_record (awarded_by_staff_id);

CREATE INDEX ix_merit_record_incident_id ON discipline.merit_record (incident_id)
WHERE
    incident_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- View: merit balance per student and academic year (zeros when no entries)
-- -----------------------------------------------------------------------------
CREATE VIEW discipline.v_student_merit_balance AS
SELECT
    pl.student_id,
    pl.academic_year_id,
    s.campus_id,
    pl.section_id,
    s.house_id,
    h.name AS house_name,
    coalesce(t.merit_points, 0) AS merit_points,
    coalesce(t.demerit_points, 0) AS demerit_points,
    coalesce(t.net_points, 0) AS net_points,
    coalesce(t.record_count, 0) AS record_count,
    t.last_awarded_on
FROM (
        SELECT DISTINCT
            ON (
                e.student_id, e.academic_year_id
            ) e.student_id, e.academic_year_id, e.section_id
        FROM sis.student_enrollment e
        ORDER BY e.student_id, e.academic_year_id, e.enrolled_on DESC
    ) pl
    JOIN sis.student s ON s.student_id = pl.student_id
    LEFT JOIN sis.house h ON h.house_id = s.house_id
    LEFT JOIN (
        SELECT
            mr.student_id, mr.academic_year_id, coalesce(
                sum(mr.points) FILTER (
                    WHERE
                        mr.points > 0
                ), 0
            )::int AS merit_points, coalesce(
                sum(mr.points) FILTER (
                    WHERE
                        mr.points < 0
                ), 0
            )::int AS demerit_points, sum(mr.points)::int AS net_points, count(*)::int AS record_count, max(mr.awarded_on) AS last_awarded_on
        FROM discipline.merit_record mr
        GROUP BY
            mr.student_id, mr.academic_year_id
    ) t ON t.student_id = pl.student_id
    AND t.academic_year_id = pl.academic_year_id
WHERE
    s.deleted_at IS NULL;

COMMENT ON VIEW discipline.v_student_merit_balance IS 'One row per (not deleted) student and academic year the student is enrolled in: section of the latest enrollment of that year, current house, merit points (sum of positive points), demerit points (sum of negative points, so zero or negative), net points, number of entries and date of the last entry. Students without entries show zeros. Backs /api/v1/student-merit-balances and /api/v1/students/{id}/merit-balance.';

COMMENT ON COLUMN discipline.v_student_merit_balance.demerit_points IS 'Sum of the negative merit_record.points of the year; zero or negative.';

COMMENT ON COLUMN discipline.v_student_merit_balance.house_id IS 'Current house of the student (sis.student.house_id); NULL on campuses without houses.';

-- -----------------------------------------------------------------------------
-- View: house standings per academic year (house points board)
-- -----------------------------------------------------------------------------
CREATE VIEW discipline.v_house_standing AS
SELECT
    h.house_id,
    h.campus_id,
    ay.academic_year_id,
    h.code AS house_code,
    h.name AS house_name,
    count(b.student_id)::int AS student_count,
    coalesce(sum(b.merit_points), 0)::int AS merit_points,
    coalesce(sum(b.demerit_points), 0)::int AS demerit_points,
    coalesce(sum(b.net_points), 0)::int AS net_points,
    rank() OVER (
        PARTITION BY
            h.campus_id,
            ay.academic_year_id
        ORDER BY coalesce(sum(b.net_points), 0) DESC
    )::int AS rank_no
FROM sis.house h
    CROSS JOIN academic.academic_year ay
    LEFT JOIN discipline.v_student_merit_balance b ON b.house_id = h.house_id
    AND b.academic_year_id = ay.academic_year_id
WHERE
    h.is_active
GROUP BY
    h.house_id,
    h.campus_id,
    ay.academic_year_id,
    h.code,
    h.name;

COMMENT ON VIEW discipline.v_house_standing IS 'One row per active house and academic year: number of enrolled students of the house, their merit, demerit and net points, and the rank within the campus (rank() so tied houses share a rank). Backs /api/v1/house-standings; campuses without houses return no rows.';

COMMENT ON COLUMN discipline.v_house_standing.rank_no IS 'Rank by net points within campus and academic year; ties share a rank and the next rank is skipped (1, 2, 2, 4).';

-- -----------------------------------------------------------------------------
-- Cross-row rule: punitive actions only for offenders; no actions on closed incidents
-- -----------------------------------------------------------------------------
CREATE FUNCTION discipline.tg_disciplinary_action_party_role() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_role    discipline.party_role;
    v_status  discipline.incident_status;
BEGIN
    SELECT p.party_role, i.status
      INTO v_role, v_status
      FROM discipline.incident_party p
      JOIN discipline.incident i ON i.incident_id = p.incident_id
     WHERE p.incident_party_id = NEW.incident_party_id;
    IF NOT FOUND THEN
        RETURN NEW;                         -- the foreign key reports the missing party
    END IF;
    IF TG_OP = 'INSERT' AND v_status = 'closed' THEN
        RAISE EXCEPTION 'Incident of party % is closed; no new disciplinary actions can be issued', NEW.incident_party_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.action_type NOT IN ('counselling', 'parent_meeting') AND v_role <> 'offender' THEN
        RAISE EXCEPTION 'Action % can only be issued to an offender (party % is a %)', NEW.action_type, NEW.incident_party_id, v_role
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION discipline.tg_disciplinary_action_party_role () IS 'BEFORE INSERT/UPDATE on disciplinary_action: punitive action types require an offender party; closed incidents accept no new actions.';

CREATE TRIGGER trg_disciplinary_action_party_role
    BEFORE INSERT OR UPDATE OF incident_party_id, action_type ON discipline.disciplinary_action
    FOR EACH ROW EXECUTE FUNCTION discipline.tg_disciplinary_action_party_role();

    -- =============================================================================
-- 29 · comms — notices with audiences, message threads, notifications
-- Module doc: docs/modules/29-comms.md
-- Depends on: core (campus), people (person), iam (app_user, role), docs (file),
-- academic (program, grade_level, section, course_offering).
-- Shared ENUMs used: comms.audience_type, comms.notification_channel,
-- comms.notification_status (02_types.sql).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUM
-- -----------------------------------------------------------------------------
CREATE TYPE comms.notice_status AS ENUM ('draft', 'published', 'archived');
COMMENT ON TYPE comms.notice_status IS 'Notice lifecycle: draft (editable, invisible) → published (visible between publish_at and expires_at) → archived (hidden, kept for the record).';

-- -----------------------------------------------------------------------------
-- notice — notice-board announcement
-- -----------------------------------------------------------------------------
CREATE TABLE comms.notice (
    notice_id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    campus_id                 uuid REFERENCES core.campus (campus_id),
    title                     text NOT NULL,
    body                      text NOT NULL,
    category                  varchar(20) NOT NULL DEFAULT 'general',
    priority                  varchar(10) NOT NULL DEFAULT 'normal',
    publish_at                timestamptz,
    expires_at                timestamptz,
    is_pinned                 boolean NOT NULL DEFAULT false,
    requires_acknowledgement  boolean NOT NULL DEFAULT false,
    file_id                   uuid REFERENCES docs.file (file_id),
    created_by_user_id        uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    status                    comms.notice_status NOT NULL DEFAULT 'draft',
    created_at                timestamptz NOT NULL DEFAULT now(),
    created_by                uuid,
    updated_at                timestamptz NOT NULL DEFAULT now(),
    updated_by                uuid,
    CONSTRAINT ck_notice_category
        CHECK (category IN ('general', 'academic', 'exam', 'event', 'holiday', 'fee', 'transport', 'health', 'emergency', 'other')),
    CONSTRAINT ck_notice_priority CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    CONSTRAINT ck_notice_window CHECK (expires_at > publish_at),
    CONSTRAINT ck_notice_published CHECK (status = 'draft' OR publish_at IS NOT NULL)
);
COMMENT ON TABLE  comms.notice IS 'Notice-board announcement for a campus (or the whole organization), targeted through notice_audience rows.';
COMMENT ON COLUMN comms.notice.campus_id IS 'Owning campus; NULL = organization-wide notice. Audience rows narrow it further.';
COMMENT ON COLUMN comms.notice.category IS 'general, academic, exam, event, holiday, fee, transport, health, emergency or other (filter chips on the notice board).';
COMMENT ON COLUMN comms.notice.priority IS 'low, normal, high or urgent; urgent notices also trigger push notifications.';
COMMENT ON COLUMN comms.notice.publish_at IS 'When the notice becomes visible; required once the notice leaves draft (ck_notice_published). May be in the future (scheduled).';
COMMENT ON COLUMN comms.notice.expires_at IS 'When the notice drops off the board; NULL = until archived.';
COMMENT ON COLUMN comms.notice.is_pinned IS 'Pinned notices are shown first.';
COMMENT ON COLUMN comms.notice.requires_acknowledgement IS 'Recipients must confirm reading it (notice_read.acknowledged_at), e.g. for policy changes or consent requests.';
COMMENT ON COLUMN comms.notice.file_id IS 'Optional attachment (PDF circular, poster).';
COMMENT ON COLUMN comms.notice.status IS 'Module ENUM comms.notice_status: draft, published, archived.';
CREATE INDEX ix_notice_campus_id ON comms.notice (campus_id);
CREATE INDEX ix_notice_board ON comms.notice (status, publish_at DESC);
CREATE INDEX ix_notice_file_id ON comms.notice (file_id) WHERE file_id IS NOT NULL;
CREATE INDEX ix_notice_created_by_user_id ON comms.notice (created_by_user_id);

-- -----------------------------------------------------------------------------
-- notice_audience — who should see a notice (one target per row)
-- -----------------------------------------------------------------------------
CREATE TABLE comms.notice_audience (
    notice_audience_id    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    notice_id             uuid NOT NULL REFERENCES comms.notice (notice_id) ON DELETE CASCADE,
    audience_type         comms.audience_type NOT NULL,
    campus_id             uuid REFERENCES core.campus (campus_id),
    role_code             core.code REFERENCES iam.role (role_code) ON UPDATE CASCADE,
    program_id            uuid REFERENCES academic.program (program_id),
    grade_level_id        uuid REFERENCES academic.grade_level (grade_level_id),
    section_id            uuid REFERENCES academic.section (section_id),
    course_offering_id    uuid REFERENCES academic.course_offering (course_offering_id),
    person_id             uuid REFERENCES people.person (person_id),
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_notice_audience_target UNIQUE NULLS NOT DISTINCT
        (notice_id, audience_type, campus_id, role_code, program_id, grade_level_id, section_id, course_offering_id, person_id),
    CONSTRAINT ck_notice_audience_target CHECK (
        num_nonnulls(campus_id, role_code, program_id, grade_level_id, section_id, course_offering_id, person_id)
            = CASE WHEN audience_type = 'everyone' THEN 0 ELSE 1 END
        AND CASE audience_type
                WHEN 'everyone'        THEN true
                WHEN 'campus'          THEN campus_id IS NOT NULL
                WHEN 'role'            THEN role_code IS NOT NULL
                WHEN 'program'         THEN program_id IS NOT NULL
                WHEN 'grade_level'     THEN grade_level_id IS NOT NULL
                WHEN 'section'         THEN section_id IS NOT NULL
                WHEN 'course_offering' THEN course_offering_id IS NOT NULL
                WHEN 'person'          THEN person_id IS NOT NULL
                ELSE false
            END)
);
COMMENT ON TABLE  comms.notice_audience IS 'Targeting rule of a notice: one row per audience (everyone, a campus, a role, program, grade level, section, course offering or a single person). A notice reaches the union of its rows.';
COMMENT ON COLUMN comms.notice_audience.audience_type IS 'Selects which single target column is filled (ck_notice_audience_target); everyone = no target column (everyone within notice.campus_id, or the whole organization when that is NULL).';
COMMENT ON COLUMN comms.notice_audience.role_code IS 'Target role (iam.role), e.g. teacher or guardian; scoped to notice.campus_id when the notice has a campus.';
COMMENT ON COLUMN comms.notice_audience.section_id IS 'Target section: its enrolled students, their guardians and the section teachers.';
COMMENT ON COLUMN comms.notice_audience.course_offering_id IS 'Target course offering: registered students and instructors.';
COMMENT ON COLUMN comms.notice_audience.person_id IS 'Target individual person (direct notice).';
CREATE INDEX ix_notice_audience_campus_id ON comms.notice_audience (campus_id) WHERE campus_id IS NOT NULL;
CREATE INDEX ix_notice_audience_role_code ON comms.notice_audience (role_code) WHERE role_code IS NOT NULL;
CREATE INDEX ix_notice_audience_program_id ON comms.notice_audience (program_id) WHERE program_id IS NOT NULL;
CREATE INDEX ix_notice_audience_grade_level_id ON comms.notice_audience (grade_level_id) WHERE grade_level_id IS NOT NULL;
CREATE INDEX ix_notice_audience_section_id ON comms.notice_audience (section_id) WHERE section_id IS NOT NULL;
CREATE INDEX ix_notice_audience_course_offering_id ON comms.notice_audience (course_offering_id) WHERE course_offering_id IS NOT NULL;
CREATE INDEX ix_notice_audience_person_id ON comms.notice_audience (person_id) WHERE person_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- notice_read — read receipts and acknowledgements (extra table)
-- -----------------------------------------------------------------------------
CREATE TABLE comms.notice_read (
    notice_read_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    notice_id             uuid NOT NULL REFERENCES comms.notice (notice_id) ON DELETE CASCADE,
    app_user_id           uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    read_at               timestamptz NOT NULL DEFAULT now(),
    acknowledged_at       timestamptz,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_notice_read_notice_user UNIQUE (notice_id, app_user_id),
    CONSTRAINT ck_notice_read_acknowledged CHECK (acknowledged_at >= read_at)
);
COMMENT ON TABLE  comms.notice_read IS 'Read receipt of a notice by a user, plus the explicit acknowledgement when the notice requires one. One row per notice and user.';
COMMENT ON COLUMN comms.notice_read.read_at IS 'First time the user opened the notice.';
COMMENT ON COLUMN comms.notice_read.acknowledged_at IS 'When the user pressed "I acknowledge" (only for notices with requires_acknowledgement).';
CREATE INDEX ix_notice_read_app_user_id ON comms.notice_read (app_user_id);

-- -----------------------------------------------------------------------------
-- message_thread — private conversation between users
-- -----------------------------------------------------------------------------
CREATE TABLE comms.message_thread (
    message_thread_id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    subject               text NOT NULL,
    context_type          varchar(30),
    context_id            uuid,
    campus_id             uuid REFERENCES core.campus (campus_id),
    created_by_user_id    uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    is_closed             boolean NOT NULL DEFAULT false,
    closed_at             timestamptz,
    last_message_at       timestamptz,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT ck_message_thread_context CHECK ((context_type IS NULL) = (context_id IS NULL)),
    CONSTRAINT ck_message_thread_context_type
        CHECK (context_type IN ('student', 'staff', 'guardian', 'incident', 'application', 'invoice',
                                'clinic_visit', 'gate_pass', 'event', 'course_offering')),
    CONSTRAINT ck_message_thread_closed CHECK (is_closed = (closed_at IS NOT NULL))
);
COMMENT ON TABLE  comms.message_thread IS 'A private conversation (teacher–guardian, staff–staff, student–teacher) with participants and messages.';
COMMENT ON COLUMN comms.message_thread.context_type IS 'Optional business object the thread is about (student, incident, invoice …); polymorphic, so no foreign key. Set together with context_id.';
COMMENT ON COLUMN comms.message_thread.context_id IS 'Primary key of the context object, e.g. sis.student.student_id when context_type = student.';
COMMENT ON COLUMN comms.message_thread.campus_id IS 'Campus context for moderation and retention reports (optional).';
COMMENT ON COLUMN comms.message_thread.is_closed IS 'Closed threads are read-only: new messages are rejected (trg_message_sender_check).';
COMMENT ON COLUMN comms.message_thread.last_message_at IS 'Denormalised sent_at of the newest message, maintained by trg_message_touch_thread; sorts the inbox.';
CREATE INDEX ix_message_thread_context ON comms.message_thread (context_type, context_id) WHERE context_id IS NOT NULL;
CREATE INDEX ix_message_thread_campus_id ON comms.message_thread (campus_id) WHERE campus_id IS NOT NULL;
CREATE INDEX ix_message_thread_created_by_user_id ON comms.message_thread (created_by_user_id);
CREATE INDEX ix_message_thread_last_message_at ON comms.message_thread (last_message_at DESC);

-- -----------------------------------------------------------------------------
-- thread_participant — members of a thread with read state
-- -----------------------------------------------------------------------------
CREATE TABLE comms.thread_participant (
    thread_participant_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    message_thread_id     uuid NOT NULL REFERENCES comms.message_thread (message_thread_id) ON DELETE CASCADE,
    app_user_id           uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    joined_at             timestamptz NOT NULL DEFAULT now(),
    left_at               timestamptz,
    last_read_at          timestamptz,
    is_muted              boolean NOT NULL DEFAULT false,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_thread_participant_thread_user UNIQUE (message_thread_id, app_user_id),
    CONSTRAINT ck_thread_participant_left CHECK (left_at >= joined_at)
);
COMMENT ON TABLE  comms.thread_participant IS 'A user taking part in a message thread, with read marker and mute flag.';
COMMENT ON COLUMN comms.thread_participant.left_at IS 'When the user left or was removed; former participants keep read access to history but cannot post.';
COMMENT ON COLUMN comms.thread_participant.last_read_at IS 'Read marker: messages with sent_at > last_read_at are unread for this user. Advanced automatically when the user posts.';
COMMENT ON COLUMN comms.thread_participant.is_muted IS 'Suppresses notifications for new messages in this thread.';
CREATE INDEX ix_thread_participant_app_user_id ON comms.thread_participant (app_user_id);

-- -----------------------------------------------------------------------------
-- message — a single post in a thread
-- -----------------------------------------------------------------------------
CREATE TABLE comms.message (
    message_id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    message_thread_id     uuid NOT NULL REFERENCES comms.message_thread (message_thread_id) ON DELETE CASCADE,
    sender_user_id        uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    body                  text NOT NULL,
    file_id               uuid REFERENCES docs.file (file_id),
    sent_at               timestamptz NOT NULL DEFAULT now(),
    edited_at             timestamptz,
    deleted_at            timestamptz,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT ck_message_edited CHECK (edited_at >= sent_at),
    CONSTRAINT ck_message_deleted CHECK (deleted_at >= sent_at)
);
COMMENT ON TABLE  comms.message IS 'A message posted in a thread by a participant, optionally with an attachment. Messages are never physically deleted.';
COMMENT ON COLUMN comms.message.sender_user_id IS 'Author; must be an active participant of the thread (trg_message_sender_check).';
COMMENT ON COLUMN comms.message.edited_at IS 'Last edit time; the UI shows an "edited" marker.';
COMMENT ON COLUMN comms.message.deleted_at IS 'Soft retraction by the sender: the UI shows "message retracted" while the body is kept for safeguarding review.';
CREATE INDEX ix_message_thread_sent_at ON comms.message (message_thread_id, sent_at);
CREATE INDEX ix_message_sender_user_id ON comms.message (sender_user_id);
CREATE INDEX ix_message_file_id ON comms.message (file_id) WHERE file_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- notification_template (L) — reusable message templates per channel
-- -----------------------------------------------------------------------------
CREATE TABLE comms.notification_template (
    notification_template_code  core.code PRIMARY KEY,
    name                        text NOT NULL,
    description                 text,
    channel                     comms.notification_channel NOT NULL,
    subject_template            text,
    body_template               text NOT NULL,
    is_mandatory                boolean NOT NULL DEFAULT false,
    sort_order                  smallint NOT NULL DEFAULT 0,
    is_active                   boolean NOT NULL DEFAULT true,
    created_at                  timestamptz NOT NULL DEFAULT now(),
    created_by                  uuid,
    updated_at                  timestamptz NOT NULL DEFAULT now(),
    updated_by                  uuid,
    CONSTRAINT ck_notification_template_subject CHECK (channel = 'sms' OR subject_template IS NOT NULL)
);
COMMENT ON TABLE  comms.notification_template IS 'Lookup: admin-editable notification template (fee_due, attendance_absent …) for one delivery channel, with {{placeholder}} tokens.';
COMMENT ON COLUMN comms.notification_template.channel IS 'Default delivery channel: in_app, email, sms or push.';
COMMENT ON COLUMN comms.notification_template.subject_template IS 'Subject or title with {{placeholders}}; required for every channel except sms.';
COMMENT ON COLUMN comms.notification_template.body_template IS 'Body with {{placeholders}} (e.g. {{student_name}}, {{due_date}}) resolved from notification.payload when rendering.';
COMMENT ON COLUMN comms.notification_template.is_mandatory IS 'Safeguarding or statutory notice (absence, clinic visit, incident): users may add channels but cannot switch off the default channel (trg_notification_preference_mandatory).';

-- -----------------------------------------------------------------------------
-- notification — one message to one user over one channel
-- -----------------------------------------------------------------------------
CREATE TABLE comms.notification (
    notification_id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    app_user_id                 uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    notification_template_code  core.code
                                    REFERENCES comms.notification_template (notification_template_code) ON UPDATE CASCADE,
    channel                     comms.notification_channel NOT NULL,
    title                       text NOT NULL,
    body                        text NOT NULL,
    payload                     jsonb NOT NULL DEFAULT '{}'::jsonb,
    status                      comms.notification_status NOT NULL DEFAULT 'queued',
    scheduled_at                timestamptz NOT NULL DEFAULT now(),
    sent_at                     timestamptz,
    delivered_at                timestamptz,
    read_at                     timestamptz,
    retry_count                 smallint NOT NULL DEFAULT 0,
    failure_reason              text,
    created_at                  timestamptz NOT NULL DEFAULT now(),
    created_by                  uuid,
    updated_at                  timestamptz NOT NULL DEFAULT now(),
    updated_by                  uuid,
    CONSTRAINT ck_notification_payload CHECK (jsonb_typeof(payload) = 'object'),
    CONSTRAINT ck_notification_sent CHECK (status IN ('queued', 'failed') OR sent_at IS NOT NULL),
    CONSTRAINT ck_notification_read CHECK ((status = 'read') = (read_at IS NOT NULL)),
    CONSTRAINT ck_notification_failed CHECK ((status = 'failed') = (failure_reason IS NOT NULL)),
    CONSTRAINT ck_notification_retry CHECK (retry_count BETWEEN 0 AND 20)
);
COMMENT ON TABLE  comms.notification IS 'Outbox and inbox of notifications: one rendered message to one user on one channel, with delivery status. Produced by business events (fee due, absence, results, notices, PTM bookings …).';
COMMENT ON COLUMN comms.notification.notification_template_code IS 'Template used to render title and body; NULL for ad-hoc notifications.';
COMMENT ON COLUMN comms.notification.payload IS 'JSON object with template variables and deep-link data, e.g. {"student_id": "…", "link": "/students/…"}.';
COMMENT ON COLUMN comms.notification.status IS 'queued → sent → delivered → read, or failed (needs failure_reason). read requires read_at.';
COMMENT ON COLUMN comms.notification.scheduled_at IS 'Earliest dispatch time; the dispatcher picks queued rows with scheduled_at <= now().';
COMMENT ON COLUMN comms.notification.sent_at IS 'Handed to the channel provider (or stored for in_app); required for sent, delivered and read.';
COMMENT ON COLUMN comms.notification.delivered_at IS 'Delivery receipt from the provider (email, sms, push).';
COMMENT ON COLUMN comms.notification.retry_count IS 'Dispatch attempts after the first failure.';
COMMENT ON COLUMN comms.notification.failure_reason IS 'Provider error of the last failed attempt; set only when status = failed.';
CREATE INDEX ix_notification_app_user_id_created_at ON comms.notification (app_user_id, created_at DESC);
CREATE INDEX ix_notification_template_code ON comms.notification (notification_template_code) WHERE notification_template_code IS NOT NULL;
CREATE INDEX ix_notification_dispatch ON comms.notification (scheduled_at) WHERE status = 'queued';
CREATE INDEX ix_notification_unread ON comms.notification (app_user_id) WHERE channel = 'in_app' AND read_at IS NULL;

-- -----------------------------------------------------------------------------
-- notification_preference — per-user channel opt-in / opt-out per template
-- (not in the §8 manifest; added for the notification preferences screen)
-- -----------------------------------------------------------------------------
CREATE TABLE comms.notification_preference (
    notification_preference_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    app_user_id                 uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    notification_template_code  core.code NOT NULL
                                    REFERENCES comms.notification_template (notification_template_code) ON UPDATE CASCADE,
    channel                     comms.notification_channel NOT NULL,
    is_enabled                  boolean NOT NULL DEFAULT true,
    created_at                  timestamptz NOT NULL DEFAULT now(),
    created_by                  uuid,
    updated_at                  timestamptz NOT NULL DEFAULT now(),
    updated_by                  uuid,
    CONSTRAINT uq_notification_preference_user_template_channel
        UNIQUE (app_user_id, notification_template_code, channel)
);
COMMENT ON TABLE  comms.notification_preference IS 'A user''s explicit choice for one notification template on one channel. No row = the template default applies (its own channel on, every other channel off).';
COMMENT ON COLUMN comms.notification_preference.channel IS 'Channel the choice applies to; may differ from notification_template.channel to add a copy (e.g. fee_due also by sms).';
COMMENT ON COLUMN comms.notification_preference.is_enabled IS 'true = deliver on this channel, false = opted out. Opting out of the default channel of a mandatory template is rejected (trg_notification_preference_mandatory).';
CREATE INDEX ix_notification_preference_template_code ON comms.notification_preference (notification_template_code);

-- -----------------------------------------------------------------------------
-- Cross-row rules for messages
-- -----------------------------------------------------------------------------
CREATE FUNCTION comms.tg_message_sender_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM comms.message_thread t
               WHERE t.message_thread_id = NEW.message_thread_id AND t.is_closed) THEN
        RAISE EXCEPTION 'Message thread % is closed', NEW.message_thread_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM comms.thread_participant tp
                   WHERE tp.message_thread_id = NEW.message_thread_id
                     AND tp.app_user_id = NEW.sender_user_id
                     AND tp.left_at IS NULL) THEN
        RAISE EXCEPTION 'User % is not an active participant of message thread %', NEW.sender_user_id, NEW.message_thread_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION comms.tg_message_sender_check() IS 'BEFORE INSERT on message: the sender must be an active participant and the thread must be open.';

CREATE TRIGGER trg_message_sender_check
    BEFORE INSERT ON comms.message
    FOR EACH ROW EXECUTE FUNCTION comms.tg_message_sender_check();

CREATE FUNCTION comms.tg_message_touch_thread() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE comms.message_thread t
       SET last_message_at = greatest(t.last_message_at, NEW.sent_at)
     WHERE t.message_thread_id = NEW.message_thread_id
       AND t.last_message_at IS DISTINCT FROM greatest(t.last_message_at, NEW.sent_at);
    UPDATE comms.thread_participant tp
       SET last_read_at = greatest(tp.last_read_at, NEW.sent_at)
     WHERE tp.message_thread_id = NEW.message_thread_id
       AND tp.app_user_id = NEW.sender_user_id
       AND tp.last_read_at IS DISTINCT FROM greatest(tp.last_read_at, NEW.sent_at);
    RETURN NULL;
END;
$$;
COMMENT ON FUNCTION comms.tg_message_touch_thread() IS 'AFTER INSERT on message: advances message_thread.last_message_at and the sender''s read marker.';

CREATE TRIGGER trg_message_touch_thread
    AFTER INSERT ON comms.message
    FOR EACH ROW EXECUTE FUNCTION comms.tg_message_touch_thread();

CREATE FUNCTION comms.tg_notification_preference_mandatory() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT NEW.is_enabled AND EXISTS (
            SELECT 1 FROM comms.notification_template nt
            WHERE nt.notification_template_code = NEW.notification_template_code
              AND nt.is_mandatory
              AND nt.channel = NEW.channel) THEN
        RAISE EXCEPTION 'Notification % is mandatory on channel % and cannot be switched off',
            NEW.notification_template_code, NEW.channel
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION comms.tg_notification_preference_mandatory() IS 'BEFORE INSERT OR UPDATE on notification_preference: the default channel of a mandatory template stays enabled.';
CREATE TRIGGER trg_notification_preference_mandatory
    BEFORE INSERT OR UPDATE OF is_enabled, channel, notification_template_code ON comms.notification_preference
    FOR EACH ROW EXECUTE FUNCTION comms.tg_notification_preference_mandatory();

-- =============================================================================
-- 30 · events — school calendar events, participants, room bookings, PTM slots
-- Module doc: docs/modules/30-events.md
-- Depends on: core (campus, room), people (person, guardian), iam (app_user),
-- docs (file), hr (staff), sis (student, student_guardian).
-- Shared ENUMs used: events.event_type, events.rsvp_status, core.approval_status
-- (02_types.sql). Overlaps are prevented with btree_gist exclusion constraints
-- on stored generated tstzrange columns (docs/01-conventions.md §5, §7.4).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs
-- -----------------------------------------------------------------------------
CREATE TYPE events.event_status AS ENUM ('scheduled', 'cancelled', 'completed');
COMMENT ON TYPE events.event_status IS 'Event lifecycle: scheduled (upcoming or running) → completed, or cancelled (needs cancelled_reason; cancels its room bookings and PTM slots).';

CREATE TYPE events.ptm_slot_status AS ENUM ('available', 'booked', 'completed', 'cancelled');
COMMENT ON TYPE events.ptm_slot_status IS 'Parent-teacher meeting slot: available (open for booking) → booked (guardian and student set) → completed (meeting held), or cancelled.';

-- -----------------------------------------------------------------------------
-- event — an entry in the school calendar
-- -----------------------------------------------------------------------------
CREATE TABLE events.event (
    event_id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    campus_id             uuid REFERENCES core.campus (campus_id),
    title                 text NOT NULL,
    description           text,
    event_type            events.event_type NOT NULL,
    starts_at             timestamptz NOT NULL,
    ends_at               timestamptz NOT NULL,
    is_all_day            boolean NOT NULL DEFAULT false,
    venue_room_id         uuid REFERENCES core.room (room_id),
    venue_text            text,
    organizer_staff_id    uuid REFERENCES hr.staff (staff_id),
    banner_file_id        uuid REFERENCES docs.file (file_id),
    is_public             boolean NOT NULL DEFAULT false,
    requires_rsvp         boolean NOT NULL DEFAULT false,
    rsvp_deadline_at      timestamptz,
    capacity              integer,
    status                events.event_status NOT NULL DEFAULT 'scheduled',
    cancelled_reason      text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT ck_event_period CHECK (ends_at > starts_at),
    CONSTRAINT ck_event_capacity CHECK (capacity > 0),
    CONSTRAINT ck_event_rsvp_deadline CHECK (rsvp_deadline_at <= starts_at),
    CONSTRAINT ck_event_rsvp_deadline_needs_rsvp CHECK (rsvp_deadline_at IS NULL OR requires_rsvp),
    CONSTRAINT ck_event_cancelled CHECK ((status = 'cancelled') = (cancelled_reason IS NOT NULL))
);
COMMENT ON TABLE  events.event IS 'A calendar event: academic or cultural function, sports day, PTM, meeting, alumni reunion, admission open day … with venue, organizer and RSVP settings.';
COMMENT ON COLUMN events.event.campus_id IS 'Hosting campus; NULL = organization-wide event (e.g. alumni reunion at an external venue).';
COMMENT ON COLUMN events.event.event_type IS 'Shared ENUM events.event_type; ptm events own ptm_slot rows (trg_ptm_slot_check).';
COMMENT ON COLUMN events.event.is_all_day IS 'Calendar display hint: show as an all-day block; starts_at and ends_at still bound the event.';
COMMENT ON COLUMN events.event.venue_room_id IS 'Room on campus where the event takes place; reserve it through room_booking.';
COMMENT ON COLUMN events.event.venue_text IS 'Free-text venue when no single room applies (sports field, external hall, online link).';
COMMENT ON COLUMN events.event.organizer_staff_id IS 'Staff member responsible for the event.';
COMMENT ON COLUMN events.event.banner_file_id IS 'Optional poster or banner image shown on the calendar and public site.';
COMMENT ON COLUMN events.event.is_public IS 'True = listed on the public website and visible to all portals; false = only to invited participants and staff.';
COMMENT ON COLUMN events.event.requires_rsvp IS 'Participants are asked to accept or decline (event_participant.rsvp_status).';
COMMENT ON COLUMN events.event.rsvp_deadline_at IS 'Last moment to RSVP; only with requires_rsvp and not after starts_at.';
COMMENT ON COLUMN events.event.capacity IS 'Maximum headcount (accepted or attended participants plus their guests, trg_event_participant_capacity); NULL = unlimited.';
COMMENT ON COLUMN events.event.status IS 'Module ENUM events.event_status: scheduled, cancelled, completed.';
COMMENT ON COLUMN events.event.cancelled_reason IS 'Why the event was cancelled; required exactly when status = cancelled.';
CREATE INDEX ix_event_campus_id_starts_at ON events.event (campus_id, starts_at);
CREATE INDEX ix_event_starts_at ON events.event (starts_at);
CREATE INDEX ix_event_venue_room_id ON events.event (venue_room_id) WHERE venue_room_id IS NOT NULL;
CREATE INDEX ix_event_organizer_staff_id ON events.event (organizer_staff_id) WHERE organizer_staff_id IS NOT NULL;
CREATE INDEX ix_event_banner_file_id ON events.event (banner_file_id) WHERE banner_file_id IS NOT NULL;
CREATE INDEX ix_event_event_type ON events.event (event_type, starts_at);

-- -----------------------------------------------------------------------------
-- event_participant — invited or registered people with RSVP and check-in
-- -----------------------------------------------------------------------------
CREATE TABLE events.event_participant (
    event_participant_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id              uuid NOT NULL REFERENCES events.event (event_id) ON DELETE CASCADE,
    person_id             uuid NOT NULL REFERENCES people.person (person_id),
    participant_role      varchar(20) NOT NULL DEFAULT 'attendee',
    rsvp_status           events.rsvp_status NOT NULL DEFAULT 'invited',
    responded_at          timestamptz,
    guest_count           smallint NOT NULL DEFAULT 0,
    checked_in_at         timestamptz,
    notes                 text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_event_participant_event_person UNIQUE (event_id, person_id),
    CONSTRAINT ck_event_participant_role
        CHECK (participant_role IN ('attendee', 'performer', 'volunteer', 'speaker', 'organizer', 'judge', 'guest')),
    CONSTRAINT ck_event_participant_guest_count CHECK (guest_count BETWEEN 0 AND 10),
    CONSTRAINT ck_event_participant_responded CHECK (rsvp_status = 'invited' OR responded_at IS NOT NULL),
    CONSTRAINT ck_event_participant_checked_in CHECK ((rsvp_status = 'attended') = (checked_in_at IS NOT NULL))
);
COMMENT ON TABLE  events.event_participant IS 'A person taking part in an event (student, guardian, staff, alumnus, guest) with role, RSVP and check-in. One row per person and event.';
COMMENT ON COLUMN events.event_participant.participant_role IS 'attendee, performer, volunteer, speaker, organizer, judge or guest.';
COMMENT ON COLUMN events.event_participant.rsvp_status IS 'Shared ENUM events.rsvp_status: invited → accepted, declined or tentative → attended (set by check-in).';
COMMENT ON COLUMN events.event_participant.responded_at IS 'When the person answered the invitation; required once rsvp_status leaves invited.';
COMMENT ON COLUMN events.event_participant.guest_count IS 'Accompanying guests (e.g. family members) counted against event.capacity.';
COMMENT ON COLUMN events.event_participant.checked_in_at IS 'Arrival scan at the venue; set exactly when rsvp_status = attended.';
CREATE INDEX ix_event_participant_person_id ON events.event_participant (person_id);
CREATE INDEX ix_event_participant_event_rsvp ON events.event_participant (event_id, rsvp_status);

-- -----------------------------------------------------------------------------
-- room_booking — reservation of a room for a time window (no double booking)
-- -----------------------------------------------------------------------------
CREATE TABLE events.room_booking (
    room_booking_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id               uuid NOT NULL REFERENCES core.room (room_id),
    event_id              uuid REFERENCES events.event (event_id),
    purpose               text NOT NULL,
    starts_at             timestamptz NOT NULL,
    ends_at               timestamptz NOT NULL,
    booking               tstzrange GENERATED ALWAYS AS (tstzrange(starts_at, ends_at, '[)')) STORED,
    expected_attendees    integer,
    booked_by_user_id     uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    status                core.approval_status NOT NULL DEFAULT 'pending',
    decided_by_user_id    uuid REFERENCES iam.app_user (app_user_id),
    decided_at            timestamptz,
    decision_note         text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT ck_room_booking_period CHECK (ends_at > starts_at),
    CONSTRAINT ck_room_booking_attendees CHECK (expected_attendees > 0),
    -- pending: no decision yet; approved/rejected: decision recorded; cancelled: keeps an
    -- earlier approval (requester withdrew it, or trg_event_cancel_cascade released it).
    CONSTRAINT ck_room_booking_decision CHECK (
        CASE status
            WHEN 'pending'   THEN decided_by_user_id IS NULL AND decided_at IS NULL
            WHEN 'cancelled' THEN num_nonnulls(decided_by_user_id, decided_at) IN (0, 2)
            ELSE decided_by_user_id IS NOT NULL AND decided_at IS NOT NULL
        END),
    CONSTRAINT ck_room_booking_rejected CHECK (status <> 'rejected' OR decision_note IS NOT NULL),
    CONSTRAINT ex_room_booking_room_overlap
        EXCLUDE USING gist (room_id WITH =, booking WITH &&) WHERE (status IN ('pending', 'approved'))
);
COMMENT ON TABLE  events.room_booking IS 'Reservation of a room (auditorium, lab, lecture hall …) for a time window, optionally for an event, with an approval workflow. Pending and approved bookings of a room never overlap (ex_room_booking_room_overlap).';
COMMENT ON COLUMN events.room_booking.event_id IS 'Event the booking serves (setup, rehearsal, the event itself); NULL for ad-hoc bookings such as meetings or exam prep.';
COMMENT ON COLUMN events.room_booking.booking IS 'Generated: half-open range [starts_at, ends_at) used by the overlap exclusion constraint, so back-to-back bookings are allowed.';
COMMENT ON COLUMN events.room_booking.status IS 'Shared ENUM core.approval_status: pending → approved or rejected; cancelled by the requester. Only pending and approved bookings hold the room.';
COMMENT ON COLUMN events.room_booking.decided_by_user_id IS 'Campus admin who approved or rejected the request; set with decided_at when status is approved or rejected, empty while pending, kept when an approved booking is later cancelled (ck_room_booking_decision).';
COMMENT ON COLUMN events.room_booking.decision_note IS 'Approver note; mandatory when rejected (e.g. conflicting event).';
CREATE INDEX ix_room_booking_room_id_starts_at ON events.room_booking (room_id, starts_at);
CREATE INDEX ix_room_booking_event_id ON events.room_booking (event_id) WHERE event_id IS NOT NULL;
CREATE INDEX ix_room_booking_booked_by_user_id ON events.room_booking (booked_by_user_id);
CREATE INDEX ix_room_booking_decided_by_user_id ON events.room_booking (decided_by_user_id) WHERE decided_by_user_id IS NOT NULL;
CREATE INDEX ix_room_booking_pending ON events.room_booking (starts_at) WHERE status = 'pending';

-- -----------------------------------------------------------------------------
-- ptm_slot — bookable parent-teacher meeting slot of a teacher within a PTM event
-- -----------------------------------------------------------------------------
CREATE TABLE events.ptm_slot (
    ptm_slot_id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id                uuid NOT NULL REFERENCES events.event (event_id) ON DELETE CASCADE,
    staff_id                uuid NOT NULL REFERENCES hr.staff (staff_id),
    room_id                 uuid REFERENCES core.room (room_id),
    starts_at               timestamptz NOT NULL,
    ends_at                 timestamptz NOT NULL,
    slot                    tstzrange GENERATED ALWAYS AS (tstzrange(starts_at, ends_at, '[)')) STORED,
    meeting_mode            varchar(10) NOT NULL DEFAULT 'in_person',
    student_id              uuid REFERENCES sis.student (student_id),
    booked_by_guardian_id   uuid REFERENCES people.guardian (guardian_id),
    booked_at               timestamptz,
    status                  events.ptm_slot_status NOT NULL DEFAULT 'available',
    meeting_notes           text,
    cancelled_reason        text,
    created_at              timestamptz NOT NULL DEFAULT now(),
    created_by              uuid,
    updated_at              timestamptz NOT NULL DEFAULT now(),
    updated_by              uuid,
    CONSTRAINT ck_ptm_slot_period CHECK (ends_at > starts_at),
    CONSTRAINT ck_ptm_slot_duration CHECK (ends_at - starts_at <= interval '2 hours'),
    CONSTRAINT ck_ptm_slot_mode CHECK (meeting_mode IN ('in_person', 'online', 'phone')),
    CONSTRAINT ck_ptm_slot_booking_fields CHECK (num_nonnulls(student_id, booked_by_guardian_id, booked_at) IN (0, 3)),
    CONSTRAINT ck_ptm_slot_booked_status CHECK (
        CASE status
            WHEN 'available' THEN student_id IS NULL
            WHEN 'booked'    THEN student_id IS NOT NULL
            WHEN 'completed' THEN student_id IS NOT NULL
            ELSE true
        END),
    CONSTRAINT ck_ptm_slot_notes CHECK (meeting_notes IS NULL OR status = 'completed'),
    CONSTRAINT ck_ptm_slot_cancelled CHECK (cancelled_reason IS NULL OR status = 'cancelled'),
    CONSTRAINT ex_ptm_slot_staff_overlap
        EXCLUDE USING gist (staff_id WITH =, slot WITH &&) WHERE (status <> 'cancelled'),
    CONSTRAINT ex_ptm_slot_guardian_overlap
        EXCLUDE USING gist (booked_by_guardian_id WITH =, slot WITH &&) WHERE (status IN ('booked', 'completed'))
);
COMMENT ON TABLE  events.ptm_slot IS 'A teacher''s meeting slot inside a PTM event. Guardians book an available slot for one of their children; a teacher never has two live slots at the same time.';
COMMENT ON COLUMN events.ptm_slot.event_id IS 'Owning event; must be of event_type ptm and the slot must lie within the event window (trg_ptm_slot_check).';
COMMENT ON COLUMN events.ptm_slot.staff_id IS 'Teacher holding the slot.';
COMMENT ON COLUMN events.ptm_slot.room_id IS 'Room where the teacher meets guardians (usually the classroom).';
COMMENT ON COLUMN events.ptm_slot.slot IS 'Generated: half-open range [starts_at, ends_at) used by the staff and guardian overlap exclusion constraints.';
COMMENT ON COLUMN events.ptm_slot.meeting_mode IS 'in_person, online (video link sent by notification) or phone.';
COMMENT ON COLUMN events.ptm_slot.student_id IS 'Student the meeting is about; NULL while the slot is available. Set together with booked_by_guardian_id and booked_at.';
COMMENT ON COLUMN events.ptm_slot.booked_by_guardian_id IS 'Guardian who booked; must be linked to the student in sis.student_guardian (trg_ptm_slot_check).';
COMMENT ON COLUMN events.ptm_slot.booked_at IS 'When the slot was booked.';
COMMENT ON COLUMN events.ptm_slot.status IS 'Module ENUM events.ptm_slot_status: available, booked, completed, cancelled. booked and completed require the booking fields; available requires them empty.';
COMMENT ON COLUMN events.ptm_slot.meeting_notes IS 'Teacher''s notes after the meeting; only for completed slots. Visible to the guardian.';
CREATE INDEX ix_ptm_slot_event_id_starts_at ON events.ptm_slot (event_id, starts_at);
CREATE INDEX ix_ptm_slot_staff_id ON events.ptm_slot (staff_id, starts_at);
CREATE INDEX ix_ptm_slot_room_id ON events.ptm_slot (room_id) WHERE room_id IS NOT NULL;
CREATE INDEX ix_ptm_slot_student_id ON events.ptm_slot (student_id) WHERE student_id IS NOT NULL;
CREATE INDEX ix_ptm_slot_booked_by_guardian_id ON events.ptm_slot (booked_by_guardian_id) WHERE booked_by_guardian_id IS NOT NULL;
CREATE INDEX ix_ptm_slot_available ON events.ptm_slot (event_id, staff_id) WHERE status = 'available';

-- -----------------------------------------------------------------------------
-- Cross-row rule: event capacity and no RSVPs to cancelled events
-- -----------------------------------------------------------------------------
CREATE FUNCTION events.tg_event_participant_capacity() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_capacity  integer;
    v_status    events.event_status;
    v_headcount bigint;
BEGIN
    -- Lock the event row so concurrent RSVPs are serialized.
    SELECT e.capacity, e.status INTO v_capacity, v_status
      FROM events.event e
     WHERE e.event_id = NEW.event_id
       FOR UPDATE;
    IF NOT FOUND THEN
        RETURN NEW;                         -- the foreign key reports the missing event
    END IF;
    IF v_status = 'cancelled' AND NEW.rsvp_status IN ('accepted', 'tentative', 'attended') THEN
        RAISE EXCEPTION 'Event % is cancelled; RSVP % is not possible', NEW.event_id, NEW.rsvp_status
            USING ERRCODE = 'check_violation';
    END IF;
    IF v_capacity IS NULL OR NEW.rsvp_status NOT IN ('accepted', 'attended') THEN
        RETURN NEW;
    END IF;
    SELECT coalesce(sum(1 + p.guest_count), 0) INTO v_headcount
      FROM events.event_participant p
     WHERE p.event_id = NEW.event_id
       AND p.rsvp_status IN ('accepted', 'attended')
       AND p.event_participant_id <> NEW.event_participant_id;
    IF v_headcount + 1 + NEW.guest_count > v_capacity THEN
        RAISE EXCEPTION 'Event % is full (capacity %, already % confirmed)', NEW.event_id, v_capacity, v_headcount
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION events.tg_event_participant_capacity() IS 'BEFORE INSERT/UPDATE on event_participant: accepted and attended headcount (including guests) must not exceed event.capacity; cancelled events accept no RSVPs.';

CREATE TRIGGER trg_event_participant_capacity
    BEFORE INSERT OR UPDATE OF event_id, rsvp_status, guest_count ON events.event_participant
    FOR EACH ROW EXECUTE FUNCTION events.tg_event_participant_capacity();

-- -----------------------------------------------------------------------------
-- Cross-row rule: PTM slot belongs to a ptm event window; booker is the
-- student's guardian
-- -----------------------------------------------------------------------------
CREATE FUNCTION events.tg_ptm_slot_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_event events.event%ROWTYPE;
BEGIN
    SELECT * INTO v_event FROM events.event e WHERE e.event_id = NEW.event_id;
    IF NOT FOUND THEN
        RETURN NEW;                         -- the foreign key reports the missing event
    END IF;
    IF v_event.event_type <> 'ptm' THEN
        RAISE EXCEPTION 'Event % is of type %, PTM slots need a ptm event', NEW.event_id, v_event.event_type
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.starts_at < v_event.starts_at OR NEW.ends_at > v_event.ends_at THEN
        RAISE EXCEPTION 'PTM slot [%, %) lies outside event % window [%, %)',
                        NEW.starts_at, NEW.ends_at, NEW.event_id, v_event.starts_at, v_event.ends_at
            USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.student_id IS NOT NULL AND NEW.booked_by_guardian_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM sis.student_guardian sg
                       WHERE sg.student_id = NEW.student_id
                         AND sg.guardian_id = NEW.booked_by_guardian_id) THEN
        RAISE EXCEPTION 'Guardian % is not linked to student %', NEW.booked_by_guardian_id, NEW.student_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION events.tg_ptm_slot_check() IS 'BEFORE INSERT/UPDATE on ptm_slot: the event must be a ptm event containing the slot, and the booking guardian must be linked to the student (sis.student_guardian).';

CREATE TRIGGER trg_ptm_slot_check
    BEFORE INSERT OR UPDATE OF event_id, starts_at, ends_at, student_id, booked_by_guardian_id ON events.ptm_slot
    FOR EACH ROW EXECUTE FUNCTION events.tg_ptm_slot_check();

-- -----------------------------------------------------------------------------
-- Cross-row rule: cancelling an event releases its rooms and PTM slots
-- -----------------------------------------------------------------------------
CREATE FUNCTION events.tg_event_cancel_cascade() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE events.room_booking rb
       SET status = 'cancelled'
     WHERE rb.event_id = NEW.event_id
       AND rb.status IN ('pending', 'approved');
    UPDATE events.ptm_slot ps
       SET status = 'cancelled',
           cancelled_reason = coalesce(ps.cancelled_reason, 'Event cancelled: ' || NEW.cancelled_reason)
     WHERE ps.event_id = NEW.event_id
       AND ps.status IN ('available', 'booked');
    RETURN NULL;
END;
$$;
COMMENT ON FUNCTION events.tg_event_cancel_cascade() IS 'AFTER UPDATE of status on event: when an event becomes cancelled, its pending/approved room bookings and open PTM slots are cancelled too.';

CREATE TRIGGER trg_event_cancel_cascade
    AFTER UPDATE OF status ON events.event
    FOR EACH ROW
    WHEN (NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM NEW.status)
    EXECUTE FUNCTION events.tg_event_cancel_cascade();
-- =============================================================================
-- 31 · alumni — alumni profiles, careers, further education, donations, mentorship
-- Module doc: docs/modules/31-alumni.md
-- Depends on: core (campus), people (person), iam (app_user), hr (staff),
--             academic (program), sis (student), finance (payment).
-- An alumnus is the post-graduation role of a person: the sis.student row stays
-- (status graduated) and alumni.alumnus links to it 1:1. Donations are pledges
-- or gifts; money only moves through finance.payment (purpose 'donation').
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs (fixed workflow states; docs/01-conventions.md §6)
-- alumni.mentorship_status is shared and lives in 02_types.sql.
-- -----------------------------------------------------------------------------
CREATE TYPE alumni.campaign_status AS ENUM ('draft', 'active', 'closed', 'cancelled');
COMMENT ON TYPE alumni.campaign_status IS 'Donation campaign lifecycle: draft (not visible), active (accepting gifts), closed (target date passed or goal met), cancelled.';

CREATE TYPE alumni.donation_status AS ENUM ('pledged', 'received', 'refunded', 'cancelled');
COMMENT ON TYPE alumni.donation_status IS 'Donation lifecycle: pledged (promise, no money yet), received (backed by a completed finance.payment), refunded, cancelled.';

-- -----------------------------------------------------------------------------
-- alumnus — alumni role of a person, one row per graduate (1:1 person, 1:1 student)
-- -----------------------------------------------------------------------------
CREATE TABLE alumni.alumnus (
    alumnus_id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id             uuid NOT NULL REFERENCES people.person (person_id),
    student_id            uuid REFERENCES sis.student (student_id),
    program_id            uuid REFERENCES academic.program (program_id),
    campus_id             uuid REFERENCES core.campus (campus_id),
    alumni_no             varchar(30) NOT NULL,
    graduation_year       smallint NOT NULL,
    graduated_on          date,
    degree_title          text,
    final_cgpa            numeric(4,2),
    honours               text,
    current_city          text,
    current_country_code  char(2),
    industry              text,
    linkedin_url          text,
    bio                   text,
    membership_status     varchar(20) NOT NULL DEFAULT 'unverified',
    is_directory_visible  boolean NOT NULL DEFAULT true,
    can_contact           boolean NOT NULL DEFAULT true,
    is_mentor_available   boolean NOT NULL DEFAULT false,
    max_mentees           smallint NOT NULL DEFAULT 2,
    verified_at           timestamptz,
    verified_by_user_id   uuid REFERENCES iam.app_user (app_user_id),
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_alumnus_person_id UNIQUE (person_id),
    CONSTRAINT uq_alumnus_student_id UNIQUE (student_id),
    CONSTRAINT uq_alumnus_alumni_no UNIQUE (alumni_no),
    CONSTRAINT ck_alumnus_graduation_year CHECK (graduation_year BETWEEN 1950 AND 2100),
    CONSTRAINT ck_alumnus_graduated_on CHECK (graduated_on IS NULL OR extract(year FROM graduated_on) = graduation_year),
    CONSTRAINT ck_alumnus_final_cgpa CHECK (final_cgpa BETWEEN 0 AND 10),
    CONSTRAINT ck_alumnus_membership_status
        CHECK (membership_status IN ('unverified', 'active', 'opted_out', 'deceased')),
    CONSTRAINT ck_alumnus_verified CHECK (membership_status <> 'active' OR verified_at IS NOT NULL),
    CONSTRAINT ck_alumnus_country CHECK (current_country_code ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_alumnus_linkedin CHECK (linkedin_url LIKE 'https://%'),
    CONSTRAINT ck_alumnus_max_mentees CHECK (max_mentees BETWEEN 0 AND 10),
    CONSTRAINT ck_alumnus_opted_out CHECK (membership_status <> 'opted_out' OR (NOT can_contact AND NOT is_directory_visible AND NOT is_mentor_available))
);
COMMENT ON TABLE  alumni.alumnus IS 'Alumni role of a person: one row per graduate, linked 1:1 to the person and (when the student record exists) to the graduated sis.student row. Holds directory, consent and mentoring preferences.';
COMMENT ON COLUMN alumni.alumnus.student_id IS 'The sis.student row the person graduated from (status graduated). NULL for graduates from before the system went live.';
COMMENT ON COLUMN alumni.alumnus.program_id IS 'Program completed (e.g. B.Sc Computer Science); NULL for legacy records without a mapped program.';
COMMENT ON COLUMN alumni.alumnus.campus_id IS 'Campus the alumnus graduated from; drives campus-level alumni reporting.';
COMMENT ON COLUMN alumni.alumnus.alumni_no IS 'Alumni association number printed on the alumni card, e.g. ALU-2024-0001.';
COMMENT ON COLUMN alumni.alumnus.graduation_year IS 'Calendar year of graduation (class of …); must match graduated_on when both are known.';
COMMENT ON COLUMN alumni.alumnus.degree_title IS 'Award as printed on the degree or leaving certificate.';
COMMENT ON COLUMN alumni.alumnus.final_cgpa IS 'Final cumulative GPA on the program grading scale (4.0 or 10-point); NULL for K-12 leavers.';
COMMENT ON COLUMN alumni.alumnus.membership_status IS 'unverified (self-registered, awaiting check against sis), active (verified), opted_out (no contact, hidden), deceased.';
COMMENT ON COLUMN alumni.alumnus.is_directory_visible IS 'Consent to appear in the alumni directory visible to other alumni and students.';
COMMENT ON COLUMN alumni.alumnus.can_contact IS 'Consent to receive alumni communications and campaign appeals.';
COMMENT ON COLUMN alumni.alumnus.is_mentor_available IS 'Alumnus accepts new mentorship requests from current students.';
COMMENT ON COLUMN alumni.alumnus.max_mentees IS 'Maximum number of simultaneously active mentorships (enforced by trg_mentorship_rules).';
COMMENT ON COLUMN alumni.alumnus.verified_by_user_id IS 'Alumni office user who verified the record against the student record.';
CREATE INDEX ix_alumnus_program_id_graduation_year ON alumni.alumnus (program_id, graduation_year);
CREATE INDEX ix_alumnus_campus_id ON alumni.alumnus (campus_id);
CREATE INDEX ix_alumnus_verified_by_user_id ON alumni.alumnus (verified_by_user_id) WHERE verified_by_user_id IS NOT NULL;
CREATE INDEX ix_alumnus_mentor_available ON alumni.alumnus (industry) WHERE is_mentor_available AND membership_status = 'active';

-- -----------------------------------------------------------------------------
-- alumni_employment — career history of an alumnus
-- -----------------------------------------------------------------------------
CREATE TABLE alumni.alumni_employment (
    alumni_employment_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    alumnus_id            uuid NOT NULL REFERENCES alumni.alumnus (alumnus_id) ON DELETE CASCADE,
    employer_name         text NOT NULL,
    job_title             text NOT NULL,
    employment_type       varchar(20) NOT NULL DEFAULT 'full_time',
    industry              text,
    city                  text,
    country_code          char(2),
    start_date            date NOT NULL,
    end_date              date,
    is_primary            boolean NOT NULL DEFAULT true,
    is_current            boolean GENERATED ALWAYS AS (end_date IS NULL) STORED,
    description           text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT ck_alumni_employment_type
        CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'internship', 'self_employed', 'freelance')),
    CONSTRAINT ck_alumni_employment_dates CHECK (end_date IS NULL OR end_date >= start_date),
    CONSTRAINT ck_alumni_employment_country CHECK (country_code ~ '^[A-Z]{2}$')
);
COMMENT ON TABLE  alumni.alumni_employment IS 'Career history of an alumnus: one row per position. The current primary position feeds the alumni directory and placement statistics.';
COMMENT ON COLUMN alumni.alumni_employment.employer_name IS 'Employer as free text. When it matches a partner.partner_organization name (e.g. TechNova Solutions) the alumni office can link the alumnus to placement drives.';
COMMENT ON COLUMN alumni.alumni_employment.employment_type IS 'full_time, part_time, contract, internship, self_employed or freelance.';
COMMENT ON COLUMN alumni.alumni_employment.is_primary IS 'Main position of the alumnus; at most one current primary position (uix_alumni_employment_primary_current).';
COMMENT ON COLUMN alumni.alumni_employment.is_current IS 'Generated: true while end_date is NULL.';
CREATE INDEX ix_alumni_employment_alumnus_id ON alumni.alumni_employment (alumnus_id, start_date DESC);
CREATE UNIQUE INDEX uix_alumni_employment_primary_current ON alumni.alumni_employment (alumnus_id)
    WHERE is_primary AND end_date IS NULL;
CREATE INDEX ix_alumni_employment_employer_name ON alumni.alumni_employment (lower(employer_name));

-- -----------------------------------------------------------------------------
-- alumni_higher_education — further study after leaving Greenwood
-- -----------------------------------------------------------------------------
CREATE TABLE alumni.alumni_higher_education (
    alumni_higher_education_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    alumnus_id            uuid NOT NULL REFERENCES alumni.alumnus (alumnus_id) ON DELETE CASCADE,
    institution_name      text NOT NULL,
    degree                text NOT NULL,
    field_of_study        text,
    study_mode            varchar(20) NOT NULL DEFAULT 'full_time',
    start_year            smallint NOT NULL,
    end_year              smallint,
    status                varchar(20) NOT NULL DEFAULT 'enrolled',
    grade_obtained        text,
    city                  text,
    country_code          char(2),
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_alumni_higher_education_entry UNIQUE (alumnus_id, institution_name, degree, start_year),
    CONSTRAINT ck_alumni_higher_education_mode CHECK (study_mode IN ('full_time', 'part_time', 'online')),
    CONSTRAINT ck_alumni_higher_education_status
        CHECK (status IN ('admitted', 'enrolled', 'completed', 'discontinued')),
    CONSTRAINT ck_alumni_higher_education_years
        CHECK (start_year BETWEEN 1950 AND 2100 AND (end_year IS NULL OR end_year >= start_year)),
    CONSTRAINT ck_alumni_higher_education_completed CHECK (status <> 'completed' OR end_year IS NOT NULL),
    CONSTRAINT ck_alumni_higher_education_country CHECK (country_code ~ '^[A-Z]{2}$')
);
COMMENT ON TABLE  alumni.alumni_higher_education IS 'Further education of an alumnus after leaving Greenwood (university, postgraduate, professional certificates); used for progression statistics.';
COMMENT ON COLUMN alumni.alumni_higher_education.study_mode IS 'full_time, part_time or online.';
COMMENT ON COLUMN alumni.alumni_higher_education.status IS 'admitted, enrolled, completed (end_year required) or discontinued.';
COMMENT ON COLUMN alumni.alumni_higher_education.grade_obtained IS 'Classification or GPA as stated by the institution, free text.';

-- -----------------------------------------------------------------------------
-- donation_campaign — fundraising appeal with a goal and a giving window
-- -----------------------------------------------------------------------------
CREATE TABLE alumni.donation_campaign (
    donation_campaign_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code                  varchar(30) NOT NULL,
    name                  text NOT NULL,
    description           text,
    fund_purpose          text NOT NULL,
    campus_id             uuid REFERENCES core.campus (campus_id),
    goal_amount           core.amount NOT NULL,
    starts_on             date NOT NULL,
    ends_on               date NOT NULL,
    status                alumni.campaign_status NOT NULL DEFAULT 'draft',
    owner_staff_id        uuid REFERENCES hr.staff (staff_id),
    is_public             boolean NOT NULL DEFAULT true,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_donation_campaign_code UNIQUE (code),
    CONSTRAINT ck_donation_campaign_dates CHECK (ends_on >= starts_on),
    CONSTRAINT ck_donation_campaign_goal CHECK (goal_amount > 0)
);
COMMENT ON TABLE  alumni.donation_campaign IS 'Fundraising appeal (scholarship fund, lab upgrade, annual giving) with a goal amount, giving window and owner. Progress is computed by alumni.v_donation_campaign_progress.';
COMMENT ON COLUMN alumni.donation_campaign.fund_purpose IS 'What the money is restricted to, as shown on receipts (e.g. need-based scholarships for BSc CS students).';
COMMENT ON COLUMN alumni.donation_campaign.campus_id IS 'Beneficiary campus; NULL = organization-wide appeal.';
COMMENT ON COLUMN alumni.donation_campaign.goal_amount IS 'Fundraising target in the organization currency.';
COMMENT ON COLUMN alumni.donation_campaign.status IS 'draft, active (accepting pledges and gifts, trg_donation_rules), closed, cancelled.';
COMMENT ON COLUMN alumni.donation_campaign.owner_staff_id IS 'Staff member accountable for the campaign (alumni relations or placement office).';
COMMENT ON COLUMN alumni.donation_campaign.is_public IS 'Shown on the alumni portal giving page; private campaigns are major-gift appeals handled by the office.';
CREATE INDEX ix_donation_campaign_campus_id ON alumni.donation_campaign (campus_id);
CREATE INDEX ix_donation_campaign_owner_staff_id ON alumni.donation_campaign (owner_staff_id);
CREATE INDEX ix_donation_campaign_status_ends_on ON alumni.donation_campaign (status, ends_on);

-- -----------------------------------------------------------------------------
-- donation — a pledge or gift, backed by a finance.payment once money arrives
-- -----------------------------------------------------------------------------
CREATE TABLE alumni.donation (
    donation_id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    donation_no           varchar(30) NOT NULL,
    donation_campaign_id  uuid REFERENCES alumni.donation_campaign (donation_campaign_id),
    donor_person_id       uuid NOT NULL REFERENCES people.person (person_id),
    payment_id            uuid REFERENCES finance.payment (payment_id),
    amount                core.amount NOT NULL,
    status                alumni.donation_status NOT NULL DEFAULT 'pledged',
    pledged_on            date NOT NULL DEFAULT current_date,
    received_at           timestamptz,
    is_anonymous          boolean NOT NULL DEFAULT false,
    dedication            text,
    donor_message         text,
    receipt_no            varchar(30),
    receipt_issued_at     timestamptz,
    cancelled_reason      text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_donation_donation_no UNIQUE (donation_no),
    CONSTRAINT uq_donation_payment_id UNIQUE (payment_id),
    CONSTRAINT uq_donation_receipt_no UNIQUE (receipt_no),
    CONSTRAINT ck_donation_amount CHECK (amount > 0),
    CONSTRAINT ck_donation_received
        CHECK (status NOT IN ('received', 'refunded') OR (payment_id IS NOT NULL AND received_at IS NOT NULL)),
    CONSTRAINT ck_donation_receipt CHECK (receipt_no IS NULL OR status IN ('received', 'refunded')),
    CONSTRAINT ck_donation_cancelled CHECK (status <> 'cancelled' OR cancelled_reason IS NOT NULL)
);
COMMENT ON TABLE  alumni.donation IS 'Pledge or gift by a person (usually an alumnus or guardian) to a campaign or the general fund. Money is never stored here twice: a received donation points at exactly one finance.payment with purpose donation.';
COMMENT ON COLUMN alumni.donation.donation_no IS 'Human-readable gift number, e.g. DON-2026-0001.';
COMMENT ON COLUMN alumni.donation.donation_campaign_id IS 'Campaign the gift supports; NULL = unrestricted general fund.';
COMMENT ON COLUMN alumni.donation.donor_person_id IS 'Person who gives; must equal finance.payment.payer_person_id once the payment is linked (trg_donation_rules).';
COMMENT ON COLUMN alumni.donation.payment_id IS 'Completed finance.payment (purpose donation) that settles this gift; at most one donation per payment. NULL while pledged.';
COMMENT ON COLUMN alumni.donation.amount IS 'Gift amount in the organization currency; equals the linked payment amount.';
COMMENT ON COLUMN alumni.donation.status IS 'pledged, received (payment linked), refunded, cancelled (reason required).';
COMMENT ON COLUMN alumni.donation.is_anonymous IS 'Hide the donor name on public honour rolls and campaign pages; the office still sees it.';
COMMENT ON COLUMN alumni.donation.dedication IS 'Optional in-honour-of or in-memory-of text printed on the receipt.';
COMMENT ON COLUMN alumni.donation.receipt_no IS 'Tax receipt number, issued once the gift is received.';
CREATE INDEX ix_donation_donation_campaign_id ON alumni.donation (donation_campaign_id, status);
CREATE INDEX ix_donation_donor_person_id ON alumni.donation (donor_person_id, pledged_on DESC);

-- -----------------------------------------------------------------------------
-- mentorship — alumnus mentors a current student
-- -----------------------------------------------------------------------------
CREATE TABLE alumni.mentorship (
    mentorship_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    mentor_alumnus_id     uuid NOT NULL REFERENCES alumni.alumnus (alumnus_id),
    mentee_student_id     uuid NOT NULL REFERENCES sis.student (student_id),
    status                alumni.mentorship_status NOT NULL DEFAULT 'requested',
    focus_area            text NOT NULL,
    goals                 text,
    meeting_frequency     varchar(20) NOT NULL DEFAULT 'monthly',
    requested_by_user_id  uuid REFERENCES iam.app_user (app_user_id),
    requested_at          timestamptz NOT NULL DEFAULT now(),
    responded_at          timestamptz,
    started_on            date,
    ended_on              date,
    decline_reason        text,
    mentee_rating         smallint,
    mentee_feedback       text,
    mentor_notes          text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT ck_mentorship_frequency CHECK (meeting_frequency IN ('weekly', 'fortnightly', 'monthly', 'ad_hoc')),
    CONSTRAINT ck_mentorship_dates CHECK (ended_on IS NULL OR started_on IS NULL OR ended_on >= started_on),
    CONSTRAINT ck_mentorship_active CHECK (status NOT IN ('active', 'completed') OR (started_on IS NOT NULL AND responded_at IS NOT NULL)),
    CONSTRAINT ck_mentorship_completed CHECK (status <> 'completed' OR ended_on IS NOT NULL),
    CONSTRAINT ck_mentorship_declined CHECK (status <> 'declined' OR (decline_reason IS NOT NULL AND responded_at IS NOT NULL)),
    CONSTRAINT ck_mentorship_rating CHECK (mentee_rating BETWEEN 1 AND 5),
    CONSTRAINT ck_mentorship_responded CHECK (responded_at IS NULL OR responded_at >= requested_at)
);
COMMENT ON TABLE  alumni.mentorship IS 'Mentoring pairing between an alumnus (mentor) and a current student (mentee): requested by the student or the office, accepted or declined by the mentor, then active until completed.';
COMMENT ON COLUMN alumni.mentorship.status IS 'requested, active, completed or declined (alumni.mentorship_status). One open pairing per mentor and mentee (uix_mentorship_open_pair).';
COMMENT ON COLUMN alumni.mentorship.focus_area IS 'What the mentee wants help with (career in data engineering, internships, higher studies abroad …).';
COMMENT ON COLUMN alumni.mentorship.meeting_frequency IS 'Agreed cadence: weekly, fortnightly, monthly or ad_hoc.';
COMMENT ON COLUMN alumni.mentorship.requested_by_user_id IS 'User who raised the request (the student or a placement officer).';
COMMENT ON COLUMN alumni.mentorship.responded_at IS 'When the mentor accepted or declined.';
COMMENT ON COLUMN alumni.mentorship.mentee_rating IS 'Mentee rating of the mentorship, 1 to 5, given at completion.';
COMMENT ON COLUMN alumni.mentorship.mentor_notes IS 'Private notes of the mentor; not shown to the mentee.';
CREATE INDEX ix_mentorship_mentor_alumnus_id ON alumni.mentorship (mentor_alumnus_id, status);
CREATE INDEX ix_mentorship_mentee_student_id ON alumni.mentorship (mentee_student_id);
CREATE INDEX ix_mentorship_requested_by_user_id ON alumni.mentorship (requested_by_user_id) WHERE requested_by_user_id IS NOT NULL;
CREATE UNIQUE INDEX uix_mentorship_open_pair ON alumni.mentorship (mentor_alumnus_id, mentee_student_id)
    WHERE status IN ('requested', 'active');

-- -----------------------------------------------------------------------------
-- Cross-row rule: a donation may only be linked to a matching donation payment,
-- and new gifts are accepted only by active campaigns.
-- -----------------------------------------------------------------------------
CREATE FUNCTION alumni.tg_donation_rules() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_purpose  text;
    v_status   text;
    v_payer    uuid;
    v_amount   numeric;
    v_campaign alumni.campaign_status;
BEGIN
    IF NEW.donation_campaign_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR NEW.donation_campaign_id IS DISTINCT FROM OLD.donation_campaign_id) THEN
        SELECT c.status INTO v_campaign
        FROM alumni.donation_campaign c
        WHERE c.donation_campaign_id = NEW.donation_campaign_id;
        IF v_campaign <> 'active' THEN
            RAISE EXCEPTION 'Donation campaign % is % and does not accept gifts', NEW.donation_campaign_id, v_campaign
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    IF NEW.payment_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR NEW.payment_id IS DISTINCT FROM OLD.payment_id
            OR NEW.amount IS DISTINCT FROM OLD.amount OR NEW.donor_person_id IS DISTINCT FROM OLD.donor_person_id) THEN
        SELECT p.purpose::text, p.status::text, p.payer_person_id, p.amount
          INTO v_purpose, v_status, v_payer, v_amount
        FROM finance.payment p
        WHERE p.payment_id = NEW.payment_id;
        IF v_purpose IS DISTINCT FROM 'donation' THEN
            RAISE EXCEPTION 'Payment % has purpose %, expected donation', NEW.payment_id, v_purpose
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_payer IS DISTINCT FROM NEW.donor_person_id THEN
            RAISE EXCEPTION 'Payment % was paid by another person than donor %', NEW.payment_id, NEW.donor_person_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_amount IS DISTINCT FROM NEW.amount THEN
            RAISE EXCEPTION 'Donation amount % differs from payment amount %', NEW.amount, v_amount
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.status = 'received' AND v_status <> 'completed' THEN
            RAISE EXCEPTION 'Payment % is %; a received donation needs a completed payment', NEW.payment_id, v_status
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION alumni.tg_donation_rules() IS 'BEFORE INSERT/UPDATE on donation: new gifts need an active campaign; a linked payment must have purpose donation, the same payer and amount, and be completed when the gift is received.';

CREATE TRIGGER trg_donation_rules
    BEFORE INSERT OR UPDATE OF donation_campaign_id, payment_id, amount, donor_person_id, status ON alumni.donation
    FOR EACH ROW EXECUTE FUNCTION alumni.tg_donation_rules();

-- -----------------------------------------------------------------------------
-- Cross-row rule: mentors must be verified and available, within capacity,
-- and cannot mentor themselves (an alumnus who is again a student).
-- -----------------------------------------------------------------------------
CREATE FUNCTION alumni.tg_mentorship_rules() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_mentor alumni.alumnus%ROWTYPE;
    v_active int;
BEGIN
    SELECT * INTO v_mentor FROM alumni.alumnus a WHERE a.alumnus_id = NEW.mentor_alumnus_id;

    IF v_mentor.student_id = NEW.mentee_student_id THEN
        RAISE EXCEPTION 'An alumnus cannot mentor their own student record'
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'INSERT' AND (v_mentor.membership_status <> 'active' OR NOT v_mentor.is_mentor_available) THEN
        RAISE EXCEPTION 'Alumnus % is not accepting mentorship requests', NEW.mentor_alumnus_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.status = 'active' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'active') THEN
        SELECT count(*) INTO v_active
        FROM alumni.mentorship m
        WHERE m.mentor_alumnus_id = NEW.mentor_alumnus_id
          AND m.status = 'active'
          AND m.mentorship_id <> NEW.mentorship_id;
        IF v_active >= v_mentor.max_mentees THEN
            RAISE EXCEPTION 'Mentor % already has % active mentees (limit %)', NEW.mentor_alumnus_id, v_active, v_mentor.max_mentees
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION alumni.tg_mentorship_rules() IS 'BEFORE INSERT/UPDATE on mentorship: mentor must be active and available for new requests, may not exceed alumnus.max_mentees active pairings, and cannot mentor their own student record.';

CREATE TRIGGER trg_mentorship_rules
    BEFORE INSERT OR UPDATE OF status, mentor_alumnus_id, mentee_student_id ON alumni.mentorship
    FOR EACH ROW EXECUTE FUNCTION alumni.tg_mentorship_rules();

-- -----------------------------------------------------------------------------
-- Views
-- -----------------------------------------------------------------------------
CREATE VIEW alumni.v_donation_campaign_progress AS
SELECT c.donation_campaign_id,
       c.code,
       c.name,
       c.status,
       c.campus_id,
       c.goal_amount,
       c.starts_on,
       c.ends_on,
       coalesce(sum(d.amount) FILTER (WHERE d.status = 'received'), 0)::numeric(12,2) AS raised_amount,
       coalesce(sum(d.amount) FILTER (WHERE d.status = 'pledged'), 0)::numeric(12,2)  AS pledged_amount,
       count(DISTINCT d.donor_person_id) FILTER (WHERE d.status IN ('received', 'pledged')) AS donor_count,
       round(100 * coalesce(sum(d.amount) FILTER (WHERE d.status = 'received'), 0) / c.goal_amount, 2) AS goal_pct
FROM alumni.donation_campaign c
LEFT JOIN alumni.donation d ON d.donation_campaign_id = c.donation_campaign_id
GROUP BY c.donation_campaign_id;
COMMENT ON VIEW alumni.v_donation_campaign_progress IS 'Campaign progress: received and pledged totals, distinct donors and percentage of goal reached (received only).';

CREATE VIEW alumni.v_alumni_directory AS
SELECT a.alumnus_id,
       a.person_id,
       p.full_name,
       a.graduation_year,
       a.program_id,
       a.campus_id,
       a.degree_title,
       a.current_city,
       a.current_country_code,
       a.industry,
       e.employer_name,
       e.job_title,
       a.is_mentor_available,
       a.linkedin_url
FROM alumni.alumnus a
JOIN people.person p ON p.person_id = a.person_id
LEFT JOIN alumni.alumni_employment e
       ON e.alumnus_id = a.alumnus_id AND e.is_primary AND e.end_date IS NULL
WHERE a.is_directory_visible
  AND a.membership_status = 'active'
  AND p.deleted_at IS NULL;
COMMENT ON VIEW alumni.v_alumni_directory IS 'Consent-filtered alumni directory: verified alumni who opted in, with their current primary employer. Used by the directory screen and the student mentor search.';

-- =============================================================================
-- 32 · visitor — guests, visits, student gate passes, guest lectures, watchlist
-- Module doc: docs/modules/32-visitor.md
-- Depends on: core (campus, room), people (person), iam (app_user, user_role),
--             docs (file), hr (staff), academic (course_offering), sis (student),
--             events (event).
-- A guest is the visitor role of a person (1:1). Every arrival at a campus gate
-- is a visit; students leaving early go out on a gate pass. Check-in consults
-- the watchlist: a deny_entry hit blocks the check-in (API 409).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs (fixed workflow states; docs/01-conventions.md §6)
-- visitor.guest_type and visitor.visit_status are shared and live in 02_types.sql.
-- -----------------------------------------------------------------------------
CREATE TYPE visitor.gate_pass_status AS ENUM ('requested', 'approved', 'rejected', 'exited', 'returned', 'cancelled', 'expired');
COMMENT ON TYPE visitor.gate_pass_status IS 'Gate pass lifecycle: requested → approved or rejected; approved → exited (left through the gate) → returned; approved passes that are never used become expired; cancelled by the requester.';

CREATE TYPE visitor.lecture_status AS ENUM ('proposed', 'confirmed', 'completed', 'cancelled');
COMMENT ON TYPE visitor.lecture_status IS 'Guest lecture lifecycle: proposed (being arranged), confirmed (date, room and speaker agreed), completed, cancelled.';

-- -----------------------------------------------------------------------------
-- guest — visitor role of a person (1:1)
-- -----------------------------------------------------------------------------
CREATE TABLE visitor.guest (
    guest_id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id             uuid NOT NULL REFERENCES people.person (person_id),
    guest_type            visitor.guest_type NOT NULL DEFAULT 'visitor',
    organization_name     text,
    designation           text,
    vendor_id             uuid REFERENCES core.vendor (vendor_id),
    id_document_type      varchar(20),
    id_document_no        varchar(40),
    id_document_key       varchar(40) GENERATED ALWAYS AS (upper(regexp_replace(id_document_no, '[^A-Za-z0-9]', '', 'g'))) STORED,
    photo_file_id         uuid REFERENCES docs.file (file_id),
    vehicle_no            varchar(20),
    safety_induction_on   date,
    nda_signed_on         date,
    is_frequent_visitor   boolean NOT NULL DEFAULT false,
    is_active             boolean NOT NULL DEFAULT true,
    notes                 text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_guest_person_id UNIQUE (person_id),
    CONSTRAINT ck_guest_id_document_type
        CHECK (id_document_type IN ('national_id', 'passport', 'driving_licence', 'employee_id', 'other')),
    CONSTRAINT ck_guest_id_document CHECK ((id_document_type IS NULL) = (id_document_no IS NULL)),
    CONSTRAINT ck_guest_vendor CHECK (vendor_id IS NULL OR guest_type IN ('vendor_rep', 'contractor'))
);
COMMENT ON TABLE  visitor.guest IS 'Visitor role of a person (1:1): guest lecturers, vendor representatives, contractors, prospective parents, inspectors and other visitors. Holds the identity document checked at the gate and against the watchlist.';
COMMENT ON COLUMN visitor.guest.guest_type IS 'Shared ENUM visitor.guest_type; drives the badge colour and which hosts may pre-register the guest.';
COMMENT ON COLUMN visitor.guest.organization_name IS 'Company, university or agency the guest represents (e.g. BrightTech Computers, Charles River University).';
COMMENT ON COLUMN visitor.guest.vendor_id IS 'Supplier the vendor representative or contractor works for, when it is a registered core.vendor.';
COMMENT ON COLUMN visitor.guest.id_document_type IS 'Photo ID shown at first check-in: national_id, passport, driving_licence, employee_id or other.';
COMMENT ON COLUMN visitor.guest.id_document_no IS 'Number of the photo ID; SENSITIVE (revoked from the reporting role).';
COMMENT ON COLUMN visitor.guest.id_document_key IS 'Generated: id_document_no upper-cased without spaces or punctuation; the watchlist matches on this key.';
COMMENT ON COLUMN visitor.guest.safety_induction_on IS 'Date the contractor or vendor completed the campus safety induction; required before unescorted work.';
COMMENT ON COLUMN visitor.guest.nda_signed_on IS 'Date a confidentiality agreement was signed (vendors with access to IT rooms or student data).';
COMMENT ON COLUMN visitor.guest.is_frequent_visitor IS 'Regular visitor (weekly supplier, visiting faculty): the front desk may issue a long-term badge.';
CREATE INDEX ix_guest_vendor_id ON visitor.guest (vendor_id) WHERE vendor_id IS NOT NULL;
CREATE INDEX ix_guest_photo_file_id ON visitor.guest (photo_file_id) WHERE photo_file_id IS NOT NULL;
CREATE INDEX ix_guest_id_document_key ON visitor.guest (id_document_key) WHERE id_document_key IS NOT NULL;
CREATE INDEX ix_guest_guest_type ON visitor.guest (guest_type);

-- -----------------------------------------------------------------------------
-- watchlist — persons or ID documents that must not enter, or only with escort
-- -----------------------------------------------------------------------------
CREATE TABLE visitor.watchlist (
    watchlist_id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id             uuid REFERENCES people.person (person_id),
    full_name             text NOT NULL,
    date_of_birth         date,
    id_document_type      varchar(20),
    id_document_no        varchar(40),
    id_document_key       varchar(40) GENERATED ALWAYS AS (upper(regexp_replace(id_document_no, '[^A-Za-z0-9]', '', 'g'))) STORED,
    photo_file_id         uuid REFERENCES docs.file (file_id),
    campus_id             uuid REFERENCES core.campus (campus_id),
    reason_category       varchar(30) NOT NULL,
    reason                text NOT NULL,
    reference_no          varchar(40),
    match_action          varchar(20) NOT NULL DEFAULT 'deny_entry',
    severity              varchar(10) NOT NULL DEFAULT 'high',
    valid_from            date NOT NULL DEFAULT current_date,
    valid_to              date,
    validity              daterange GENERATED ALWAYS AS (daterange(valid_from, valid_to, '[]')) STORED,
    added_by_user_id      uuid NOT NULL REFERENCES iam.app_user (app_user_id),
    lifted_at             timestamptz,
    lifted_by_user_id     uuid REFERENCES iam.app_user (app_user_id),
    lift_reason           text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT ck_watchlist_identifier CHECK (num_nonnulls(person_id, id_document_no) >= 1),
    CONSTRAINT ck_watchlist_id_document_type
        CHECK (id_document_type IN ('national_id', 'passport', 'driving_licence', 'employee_id', 'other')),
    CONSTRAINT ck_watchlist_id_document CHECK ((id_document_type IS NULL) = (id_document_no IS NULL)),
    CONSTRAINT ck_watchlist_reason_category
        CHECK (reason_category IN ('court_order', 'custody_dispute', 'trespass', 'misconduct', 'police_advisory', 'contract_breach', 'other')),
    CONSTRAINT ck_watchlist_match_action CHECK (match_action IN ('deny_entry', 'escort_required', 'notify_security')),
    CONSTRAINT ck_watchlist_severity CHECK (severity IN ('low', 'medium', 'high')),
    CONSTRAINT ck_watchlist_validity CHECK (valid_to IS NULL OR valid_to >= valid_from),
    CONSTRAINT ck_watchlist_lifted
        CHECK ((lifted_at IS NULL) = (lifted_by_user_id IS NULL) AND (lifted_at IS NULL) = (lift_reason IS NULL))
);
COMMENT ON TABLE  visitor.watchlist IS 'Security watchlist: persons (known to the system or identified only by name and ID document) who must be denied entry, escorted, or reported to security. SENSITIVE: visible to the security, principal and campus_admin roles only.';
COMMENT ON COLUMN visitor.watchlist.person_id IS 'Matching person when known to the system (e.g. a guardian under a court order); NULL for outsiders identified by ID document only.';
COMMENT ON COLUMN visitor.watchlist.full_name IS 'Name as given in the order or advisory; shown to the front desk on a hit.';
COMMENT ON COLUMN visitor.watchlist.id_document_no IS 'ID document of the listed person; SENSITIVE. Matched through id_document_key against visitor.guest.';
COMMENT ON COLUMN visitor.watchlist.id_document_key IS 'Generated: normalized id_document_no (upper case, letters and digits only) used for matching.';
COMMENT ON COLUMN visitor.watchlist.campus_id IS 'Campus the entry applies to; NULL = every campus.';
COMMENT ON COLUMN visitor.watchlist.reason_category IS 'court_order, custody_dispute, trespass, misconduct, police_advisory, contract_breach or other.';
COMMENT ON COLUMN visitor.watchlist.reference_no IS 'Court order, police or incident reference that justifies the entry.';
COMMENT ON COLUMN visitor.watchlist.match_action IS 'What a hit does at check-in: deny_entry (check-in rejected, API 409), escort_required (visit needs escort_person_id), notify_security (allowed, security alerted).';
COMMENT ON COLUMN visitor.watchlist.validity IS 'Generated daterange [valid_from, valid_to]; open-ended when valid_to is NULL.';
COMMENT ON COLUMN visitor.watchlist.lifted_at IS 'Entry withdrawn early (order expired or revoked); lifted entries never match. Rows are never deleted.';
CREATE INDEX ix_watchlist_person_id ON visitor.watchlist (person_id) WHERE person_id IS NOT NULL;
CREATE INDEX ix_watchlist_id_document_key ON visitor.watchlist (id_document_key) WHERE id_document_key IS NOT NULL;
CREATE INDEX ix_watchlist_photo_file_id ON visitor.watchlist (photo_file_id) WHERE photo_file_id IS NOT NULL;
CREATE INDEX ix_watchlist_campus_id ON visitor.watchlist (campus_id);
CREATE INDEX ix_watchlist_added_by_user_id ON visitor.watchlist (added_by_user_id);
CREATE INDEX ix_watchlist_lifted_by_user_id ON visitor.watchlist (lifted_by_user_id) WHERE lifted_by_user_id IS NOT NULL;
CREATE INDEX ix_watchlist_validity ON visitor.watchlist USING gist (validity) WHERE lifted_at IS NULL;
CREATE INDEX ix_watchlist_full_name_trgm ON visitor.watchlist USING gin (full_name gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- visit — one arrival of a guest at a campus, pre-registered or walk-in
-- -----------------------------------------------------------------------------
CREATE TABLE visitor.visit (
    visit_id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    visit_no                   varchar(30) NOT NULL,
    guest_id                   uuid NOT NULL REFERENCES visitor.guest (guest_id),
    campus_id                  uuid NOT NULL REFERENCES core.campus (campus_id),
    host_person_id             uuid REFERENCES people.person (person_id),
    purpose                    varchar(30) NOT NULL,
    purpose_detail             text,
    status                     visitor.visit_status NOT NULL DEFAULT 'pre_registered',
    check_in_method            varchar(20),
    expected_at                timestamptz,
    expected_until             timestamptz,
    pre_registered_by_user_id  uuid REFERENCES iam.app_user (app_user_id),
    party_size                 smallint NOT NULL DEFAULT 1,
    destination_room_id        uuid REFERENCES core.room (room_id),
    escort_person_id           uuid REFERENCES people.person (person_id),
    badge_no                   varchar(20),
    vehicle_no                 varchar(20),
    items_declared             text,
    checked_in_at              timestamptz,
    checked_in_by_user_id      uuid REFERENCES iam.app_user (app_user_id),
    checked_out_at             timestamptz,
    checked_out_by_user_id     uuid REFERENCES iam.app_user (app_user_id),
    watchlist_id               uuid REFERENCES visitor.watchlist (watchlist_id),
    denied_reason              text,
    cancelled_reason           text,
    notes                      text,
    created_at                 timestamptz NOT NULL DEFAULT now(),
    created_by                 uuid,
    updated_at                 timestamptz NOT NULL DEFAULT now(),
    updated_by                 uuid,
    CONSTRAINT uq_visit_visit_no UNIQUE (visit_no),
    CONSTRAINT ck_visit_purpose
        CHECK (purpose IN ('meeting', 'guest_lecture', 'admission_visit', 'delivery', 'maintenance', 'inspection', 'event', 'pickup', 'interview', 'other')),
    CONSTRAINT ck_visit_check_in_method CHECK (check_in_method IN ('front_desk', 'kiosk', 'qr_pre_registration')),
    CONSTRAINT ck_visit_expected CHECK (expected_until IS NULL OR expected_until > expected_at),
    CONSTRAINT ck_visit_pre_registered CHECK (status <> 'pre_registered' OR expected_at IS NOT NULL),
    CONSTRAINT ck_visit_party_size CHECK (party_size BETWEEN 1 AND 50),
    CONSTRAINT ck_visit_checked_in
        CHECK (status NOT IN ('checked_in', 'checked_out') OR (checked_in_at IS NOT NULL AND check_in_method IS NOT NULL AND badge_no IS NOT NULL)),
    CONSTRAINT ck_visit_checked_out CHECK ((status = 'checked_out') = (checked_out_at IS NOT NULL)),
    CONSTRAINT ck_visit_check_out_after_in CHECK (checked_out_at IS NULL OR checked_out_at >= checked_in_at),
    CONSTRAINT ck_visit_denied CHECK ((status = 'denied') = (denied_reason IS NOT NULL)),
    CONSTRAINT ck_visit_cancelled CHECK ((status = 'cancelled') = (cancelled_reason IS NOT NULL))
);
COMMENT ON TABLE  visitor.visit IS 'One arrival of a guest at a campus: pre-registered by a host or walk-in, checked in at the front desk or kiosk against the watchlist, badge issued, checked out on leaving.';
COMMENT ON COLUMN visitor.visit.visit_no IS 'Visit number printed on the badge slip, e.g. VIS-GWN-2026-000412.';
COMMENT ON COLUMN visitor.visit.host_person_id IS 'Person being visited (staff member, student for pickups, the hostel warden); NULL for deliveries to the front desk.';
COMMENT ON COLUMN visitor.visit.purpose IS 'meeting, guest_lecture, admission_visit, delivery, maintenance, inspection, event, pickup, interview or other.';
COMMENT ON COLUMN visitor.visit.status IS 'Shared ENUM visitor.visit_status: pre_registered → checked_in → checked_out; denied (reason required) or cancelled.';
COMMENT ON COLUMN visitor.visit.check_in_method IS 'front_desk (security officer), kiosk (self-service) or qr_pre_registration (host-issued QR code scanned at the gate).';
COMMENT ON COLUMN visitor.visit.expected_at IS 'Expected arrival given by the host at pre-registration; required while pre_registered.';
COMMENT ON COLUMN visitor.visit.pre_registered_by_user_id IS 'Host or office user who pre-registered the visit; NULL for walk-ins.';
COMMENT ON COLUMN visitor.visit.party_size IS 'Number of people entering on this visit including the guest (e.g. parent with a younger child).';
COMMENT ON COLUMN visitor.visit.escort_person_id IS 'Staff member escorting the guest; required when an escort_required watchlist entry matches (trg_visit_check_in).';
COMMENT ON COLUMN visitor.visit.badge_no IS 'Visitor badge handed out at check-in; unique per campus among guests on campus (uix_visit_badge_on_campus).';
COMMENT ON COLUMN visitor.visit.items_declared IS 'Equipment declared at the gate (laptops, tools, samples) and checked again at check-out.';
COMMENT ON COLUMN visitor.visit.checked_in_by_user_id IS 'Security officer who checked the guest in; NULL for kiosk check-ins.';
COMMENT ON COLUMN visitor.visit.watchlist_id IS 'Watchlist entry that matched at check-in (escort or notify), or that caused a recorded denial.';
COMMENT ON COLUMN visitor.visit.denied_reason IS 'Why entry was refused (watchlist hit, no photo ID, host unavailable); required exactly when status is denied.';
CREATE INDEX ix_visit_guest_id ON visitor.visit (guest_id, checked_in_at DESC);
CREATE INDEX ix_visit_campus_id_status ON visitor.visit (campus_id, status, expected_at);
CREATE INDEX ix_visit_host_person_id ON visitor.visit (host_person_id) WHERE host_person_id IS NOT NULL;
CREATE INDEX ix_visit_pre_registered_by_user_id ON visitor.visit (pre_registered_by_user_id) WHERE pre_registered_by_user_id IS NOT NULL;
CREATE INDEX ix_visit_destination_room_id ON visitor.visit (destination_room_id) WHERE destination_room_id IS NOT NULL;
CREATE INDEX ix_visit_escort_person_id ON visitor.visit (escort_person_id) WHERE escort_person_id IS NOT NULL;
CREATE INDEX ix_visit_checked_in_by_user_id ON visitor.visit (checked_in_by_user_id) WHERE checked_in_by_user_id IS NOT NULL;
CREATE INDEX ix_visit_checked_out_by_user_id ON visitor.visit (checked_out_by_user_id) WHERE checked_out_by_user_id IS NOT NULL;
CREATE INDEX ix_visit_watchlist_id ON visitor.visit (watchlist_id) WHERE watchlist_id IS NOT NULL;
CREATE INDEX ix_visit_checked_in_at ON visitor.visit (checked_in_at);
CREATE UNIQUE INDEX uix_visit_guest_on_campus ON visitor.visit (guest_id) WHERE status = 'checked_in';
CREATE UNIQUE INDEX uix_visit_badge_on_campus ON visitor.visit (campus_id, badge_no) WHERE status = 'checked_in';

-- -----------------------------------------------------------------------------
-- gate_pass — permission for a student to leave campus during school hours
-- -----------------------------------------------------------------------------
CREATE TABLE visitor.gate_pass (
    gate_pass_id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    pass_no                    varchar(30) NOT NULL,
    student_id                 uuid NOT NULL REFERENCES sis.student (student_id),
    campus_id                  uuid NOT NULL REFERENCES core.campus (campus_id),
    pass_type                  varchar(20) NOT NULL,
    reason                     text NOT NULL,
    status                     visitor.gate_pass_status NOT NULL DEFAULT 'requested',
    out_from                   timestamptz NOT NULL,
    valid_until                timestamptz NOT NULL,
    pass_window                tstzrange GENERATED ALWAYS AS (tstzrange(out_from, valid_until, '[)')) STORED,
    is_return_expected         boolean NOT NULL DEFAULT false,
    pickup_person_id           uuid REFERENCES people.person (person_id),
    requested_by_user_id       uuid REFERENCES iam.app_user (app_user_id),
    requested_at               timestamptz NOT NULL DEFAULT now(),
    approved_by_user_id        uuid REFERENCES iam.app_user (app_user_id),
    approved_at                timestamptz,
    rejection_reason           text,
    verification_code          varchar(12) NOT NULL,
    guardian_notified_at       timestamptz,
    exited_at                  timestamptz,
    exit_recorded_by_user_id   uuid REFERENCES iam.app_user (app_user_id),
    pickup_id_verified         boolean NOT NULL DEFAULT false,
    returned_at                timestamptz,
    return_recorded_by_user_id uuid REFERENCES iam.app_user (app_user_id),
    cancelled_reason           text,
    notes                      text,
    created_at                 timestamptz NOT NULL DEFAULT now(),
    created_by                 uuid,
    updated_at                 timestamptz NOT NULL DEFAULT now(),
    updated_by                 uuid,
    CONSTRAINT uq_gate_pass_pass_no UNIQUE (pass_no),
    CONSTRAINT uq_gate_pass_verification_code UNIQUE (verification_code),
    CONSTRAINT ck_gate_pass_type
        CHECK (pass_type IN ('early_leave', 'medical', 'hostel_outing', 'hostel_home_leave', 'official_duty', 'other')),
    CONSTRAINT ck_gate_pass_window CHECK (valid_until > out_from),
    CONSTRAINT ck_gate_pass_pickup CHECK (pass_type NOT IN ('early_leave', 'medical') OR pickup_person_id IS NOT NULL),
    CONSTRAINT ck_gate_pass_verification_code CHECK (verification_code ~ '^[A-Z0-9]{6,12}$'),
    CONSTRAINT ck_gate_pass_approved
        CHECK (status IN ('requested', 'rejected', 'cancelled') OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL)),
    CONSTRAINT ck_gate_pass_approval_order CHECK (approved_at IS NULL OR approved_at >= requested_at),
    CONSTRAINT ck_gate_pass_self_approval CHECK (approved_by_user_id <> requested_by_user_id),
    CONSTRAINT ck_gate_pass_rejected CHECK ((status = 'rejected') = (rejection_reason IS NOT NULL)),
    CONSTRAINT ck_gate_pass_exited CHECK (status NOT IN ('exited', 'returned') OR exited_at IS NOT NULL),
    CONSTRAINT ck_gate_pass_returned CHECK ((status = 'returned') = (returned_at IS NOT NULL)),
    CONSTRAINT ck_gate_pass_return_after_exit CHECK (returned_at IS NULL OR returned_at >= exited_at),
    CONSTRAINT ck_gate_pass_cancelled CHECK ((status = 'cancelled') = (cancelled_reason IS NOT NULL)),
    CONSTRAINT ex_gate_pass_student_window EXCLUDE USING gist (student_id WITH =, pass_window WITH &&)
        WHERE (status IN ('requested', 'approved', 'exited'))
);
COMMENT ON TABLE  visitor.gate_pass IS 'Permission for a student to leave campus during school hours (early leave, medical, hostel outing or home leave, official duty). Approved by a teacher, class teacher or warden, verified at the gate by security with the verification code.';
COMMENT ON COLUMN visitor.gate_pass.pass_no IS 'Pass number shown on the slip and the guardian notification, e.g. GP-GWN-2026-0101.';
COMMENT ON COLUMN visitor.gate_pass.pass_type IS 'early_leave and medical need a pickup person; hostel_outing and hostel_home_leave must be approved by a hostel warden (trg_gate_pass_rules).';
COMMENT ON COLUMN visitor.gate_pass.status IS 'visitor.gate_pass_status; transitions are enforced by trg_gate_pass_rules.';
COMMENT ON COLUMN visitor.gate_pass.out_from IS 'Earliest time the student may pass the gate.';
COMMENT ON COLUMN visitor.gate_pass.valid_until IS 'Pass expires at this time; for passes with a return it is the latest return time.';
COMMENT ON COLUMN visitor.gate_pass.pass_window IS 'Generated tstzrange [out_from, valid_until); open passes of a student may not overlap (ex_gate_pass_student_window, API 409).';
COMMENT ON COLUMN visitor.gate_pass.is_return_expected IS 'Student comes back the same day (hostel outing, official duty); security records returned_at.';
COMMENT ON COLUMN visitor.gate_pass.pickup_person_id IS 'Adult collecting the student (a guardian, or another adult named by the guardian); security checks photo ID (pickup_id_verified).';
COMMENT ON COLUMN visitor.gate_pass.requested_by_user_id IS 'Guardian, student (City campus) or staff user who raised the request.';
COMMENT ON COLUMN visitor.gate_pass.approved_by_user_id IS 'Approver; must hold teacher, class_teacher, hostel_warden, principal or campus_admin on the pass campus (warden or principal for hostel passes) and cannot be the requester.';
COMMENT ON COLUMN visitor.gate_pass.verification_code IS 'Short code (also encoded in the QR on the slip) that the gate officer enters to verify the pass.';
COMMENT ON COLUMN visitor.gate_pass.guardian_notified_at IS 'When the guardian notification for the approval or the exit was sent.';
COMMENT ON COLUMN visitor.gate_pass.exit_recorded_by_user_id IS 'Security officer who let the student out.';
COMMENT ON COLUMN visitor.gate_pass.pickup_id_verified IS 'Security confirmed the photo ID of the pickup person at exit.';
CREATE INDEX ix_gate_pass_student_id ON visitor.gate_pass (student_id, out_from DESC);
CREATE INDEX ix_gate_pass_campus_id_status ON visitor.gate_pass (campus_id, status, out_from);
CREATE INDEX ix_gate_pass_pickup_person_id ON visitor.gate_pass (pickup_person_id) WHERE pickup_person_id IS NOT NULL;
CREATE INDEX ix_gate_pass_requested_by_user_id ON visitor.gate_pass (requested_by_user_id) WHERE requested_by_user_id IS NOT NULL;
CREATE INDEX ix_gate_pass_approved_by_user_id ON visitor.gate_pass (approved_by_user_id) WHERE approved_by_user_id IS NOT NULL;
CREATE INDEX ix_gate_pass_exit_recorded_by_user_id ON visitor.gate_pass (exit_recorded_by_user_id) WHERE exit_recorded_by_user_id IS NOT NULL;
CREATE INDEX ix_gate_pass_return_recorded_by_user_id ON visitor.gate_pass (return_recorded_by_user_id) WHERE return_recorded_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- guest_lecture — a session delivered by a guest, optionally tied to a course
-- offering and a calendar event
-- -----------------------------------------------------------------------------
CREATE TABLE visitor.guest_lecture (
    guest_lecture_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    guest_id              uuid NOT NULL REFERENCES visitor.guest (guest_id),
    campus_id             uuid NOT NULL REFERENCES core.campus (campus_id),
    course_offering_id    uuid REFERENCES academic.course_offering (course_offering_id),
    event_id              uuid REFERENCES events.event (event_id),
    coordinator_staff_id  uuid NOT NULL REFERENCES hr.staff (staff_id),
    room_id               uuid REFERENCES core.room (room_id),
    visit_id              uuid REFERENCES visitor.visit (visit_id),
    title                 text NOT NULL,
    abstract              text,
    starts_at             timestamptz NOT NULL,
    ends_at               timestamptz NOT NULL,
    lecture_period        tstzrange GENERATED ALWAYS AS (tstzrange(starts_at, ends_at, '[)')) STORED,
    status                visitor.lecture_status NOT NULL DEFAULT 'proposed',
    expected_audience     smallint,
    actual_attendance     smallint,
    honorarium_amount     core.amount NOT NULL DEFAULT 0,
    honorarium_status     varchar(20) NOT NULL DEFAULT 'not_applicable',
    poster_file_id        uuid REFERENCES docs.file (file_id),
    feedback_rating       numeric(3,2),
    cancelled_reason      text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_guest_lecture_visit_id UNIQUE (visit_id),
    CONSTRAINT ck_guest_lecture_period CHECK (ends_at > starts_at),
    CONSTRAINT ck_guest_lecture_audience CHECK (expected_audience > 0 AND actual_attendance >= 0),
    CONSTRAINT ck_guest_lecture_completed CHECK (status <> 'completed' OR actual_attendance IS NOT NULL),
    CONSTRAINT ck_guest_lecture_cancelled CHECK ((status = 'cancelled') = (cancelled_reason IS NOT NULL)),
    CONSTRAINT ck_guest_lecture_honorarium_status
        CHECK (honorarium_status IN ('not_applicable', 'pending', 'approved', 'paid')),
    CONSTRAINT ck_guest_lecture_honorarium CHECK ((honorarium_status = 'not_applicable') = (honorarium_amount = 0)),
    CONSTRAINT ck_guest_lecture_feedback CHECK (feedback_rating BETWEEN 1 AND 5),
    CONSTRAINT ex_guest_lecture_guest_period EXCLUDE USING gist (guest_id WITH =, lecture_period WITH &&)
        WHERE (status <> 'cancelled')
);
COMMENT ON TABLE  visitor.guest_lecture IS 'A lecture, talk or workshop delivered by a guest: linked to the course offering it enriches and the calendar event that publishes it, with coordinator, room, honorarium and attendance.';
COMMENT ON COLUMN visitor.guest_lecture.course_offering_id IS 'Course offering the session belongs to (e.g. CS203 Fall 2026); NULL for general talks. Must be on the same campus (trg_guest_lecture_check).';
COMMENT ON COLUMN visitor.guest_lecture.event_id IS 'Calendar event that announces the lecture and collects RSVPs; the lecture must lie within the event time window.';
COMMENT ON COLUMN visitor.guest_lecture.coordinator_staff_id IS 'Faculty member who invited the guest and hosts the session.';
COMMENT ON COLUMN visitor.guest_lecture.visit_id IS 'Visit (check-in) of the guest on the lecture day, linked once the guest arrives.';
COMMENT ON COLUMN visitor.guest_lecture.lecture_period IS 'Generated tstzrange [starts_at, ends_at); one guest cannot give overlapping lectures (ex_guest_lecture_guest_period).';
COMMENT ON COLUMN visitor.guest_lecture.status IS 'visitor.lecture_status: proposed, confirmed, completed (attendance required), cancelled (reason required).';
COMMENT ON COLUMN visitor.guest_lecture.honorarium_amount IS 'Fee agreed with the speaker; paid through finance as an expense. 0 when not_applicable.';
COMMENT ON COLUMN visitor.guest_lecture.honorarium_status IS 'not_applicable, pending, approved or paid.';
COMMENT ON COLUMN visitor.guest_lecture.feedback_rating IS 'Average audience feedback, 1.00 to 5.00, from the post-lecture survey.';
CREATE INDEX ix_guest_lecture_guest_id ON visitor.guest_lecture (guest_id);
CREATE INDEX ix_guest_lecture_campus_id_starts_at ON visitor.guest_lecture (campus_id, starts_at);
CREATE INDEX ix_guest_lecture_course_offering_id ON visitor.guest_lecture (course_offering_id) WHERE course_offering_id IS NOT NULL;
CREATE INDEX ix_guest_lecture_event_id ON visitor.guest_lecture (event_id) WHERE event_id IS NOT NULL;
CREATE INDEX ix_guest_lecture_coordinator_staff_id ON visitor.guest_lecture (coordinator_staff_id);
CREATE INDEX ix_guest_lecture_room_id ON visitor.guest_lecture (room_id) WHERE room_id IS NOT NULL;
CREATE INDEX ix_guest_lecture_poster_file_id ON visitor.guest_lecture (poster_file_id) WHERE poster_file_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Watchlist matching (used by trg_visit_check_in and by the check-in API)
-- -----------------------------------------------------------------------------
CREATE FUNCTION visitor.fn_watchlist_matches(p_person_id uuid, p_id_document_no text, p_campus_id uuid,
                                             p_on date DEFAULT current_date)
    RETURNS SETOF visitor.watchlist
    LANGUAGE sql STABLE
AS $$
    SELECT w.*
    FROM visitor.watchlist w
    WHERE w.lifted_at IS NULL
      AND w.validity @> p_on
      AND (w.campus_id IS NULL OR w.campus_id = p_campus_id)
      AND ((p_person_id IS NOT NULL AND w.person_id = p_person_id)
           OR (p_id_document_no IS NOT NULL
               AND w.id_document_key = upper(regexp_replace(p_id_document_no, '[^A-Za-z0-9]', '', 'g'))))
    ORDER BY CASE w.match_action WHEN 'deny_entry' THEN 1 WHEN 'escort_required' THEN 2 ELSE 3 END,
             w.valid_from DESC
$$;
COMMENT ON FUNCTION visitor.fn_watchlist_matches(uuid, text, uuid, date) IS 'Active, unlifted watchlist entries for a person or ID document on a campus and date, strictest action first (deny_entry, escort_required, notify_security).';

-- -----------------------------------------------------------------------------
-- Cross-row rule: check-in consults the watchlist
-- -----------------------------------------------------------------------------
CREATE FUNCTION visitor.tg_visit_check_in() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_person uuid;
    v_doc    text;
    v_active boolean;
    v_hit    visitor.watchlist%ROWTYPE;
BEGIN
    IF NEW.status = 'checked_in' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'checked_in') THEN
        IF TG_OP = 'UPDATE' AND OLD.status <> 'pre_registered' THEN
            RAISE EXCEPTION 'Visit % is % and cannot be checked in', NEW.visit_no, OLD.status
                USING ERRCODE = 'check_violation';
        END IF;

        SELECT g.person_id, g.id_document_no, g.is_active INTO v_person, v_doc, v_active
        FROM visitor.guest g
        WHERE g.guest_id = NEW.guest_id;
        IF NOT v_active THEN
            RAISE EXCEPTION 'Guest % is inactive and cannot be checked in', NEW.guest_id
                USING ERRCODE = 'check_violation';
        END IF;

        SELECT * INTO v_hit
        FROM visitor.fn_watchlist_matches(v_person, v_doc, NEW.campus_id, coalesce(NEW.checked_in_at, now())::date)
        LIMIT 1;
        IF FOUND THEN
            IF v_hit.match_action = 'deny_entry' THEN
                RAISE EXCEPTION 'Watchlist hit for %: entry denied', v_hit.full_name
                    USING ERRCODE = 'check_violation',
                          DETAIL = 'watchlist_id=' || v_hit.watchlist_id || ', reason_category=' || v_hit.reason_category;
            ELSIF v_hit.match_action = 'escort_required' AND NEW.escort_person_id IS NULL THEN
                RAISE EXCEPTION 'Watchlist entry for % requires an escort; set escort_person_id', v_hit.full_name
                    USING ERRCODE = 'check_violation',
                          DETAIL = 'watchlist_id=' || v_hit.watchlist_id;
            END IF;
            NEW.watchlist_id := v_hit.watchlist_id;
        END IF;
        NEW.checked_in_by_user_id := coalesce(NEW.checked_in_by_user_id,
                                              CASE WHEN NEW.check_in_method <> 'kiosk' THEN core.fn_current_user_id() END);
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.status = 'checked_out' AND OLD.status IS DISTINCT FROM 'checked_out' THEN
        IF OLD.status <> 'checked_in' THEN
            RAISE EXCEPTION 'Visit % is % and cannot be checked out', NEW.visit_no, OLD.status
                USING ERRCODE = 'check_violation';
        END IF;
        NEW.checked_out_by_user_id := coalesce(NEW.checked_out_by_user_id, core.fn_current_user_id());
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION visitor.tg_visit_check_in() IS 'BEFORE INSERT/UPDATE on visit: check-in only from pre_registered (or as a walk-in insert) for active guests; a deny_entry watchlist hit rejects it, escort_required needs escort_person_id; matching entry is stored in watchlist_id. Check-out only from checked_in. Stamps the acting user from app.user_id.';

CREATE TRIGGER trg_visit_check_in
    BEFORE INSERT OR UPDATE OF status, escort_person_id ON visitor.visit
    FOR EACH ROW EXECUTE FUNCTION visitor.tg_visit_check_in();

-- -----------------------------------------------------------------------------
-- Cross-row rule: gate pass workflow, approver roles and student campus
-- -----------------------------------------------------------------------------
CREATE FUNCTION visitor.tg_gate_pass_rules() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_student_campus uuid;
    v_student_status text;
    v_roles          text[];
BEGIN
    IF TG_OP = 'INSERT' OR NEW.student_id IS DISTINCT FROM OLD.student_id OR NEW.campus_id IS DISTINCT FROM OLD.campus_id THEN
        SELECT s.campus_id, s.status::text INTO v_student_campus, v_student_status
        FROM sis.student s
        WHERE s.student_id = NEW.student_id;
        IF v_student_campus IS DISTINCT FROM NEW.campus_id THEN
            RAISE EXCEPTION 'Student % belongs to another campus than the gate pass', NEW.student_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF TG_OP = 'INSERT' AND v_student_status <> 'active' THEN
            RAISE EXCEPTION 'Student % is % and cannot get a gate pass', NEW.student_id, v_student_status
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status
       AND (OLD.status::text, NEW.status::text) NOT IN (
           ('requested', 'approved'), ('requested', 'rejected'), ('requested', 'cancelled'),
           ('approved', 'exited'), ('approved', 'cancelled'), ('approved', 'expired'),
           ('exited', 'returned')) THEN
        RAISE EXCEPTION 'Gate pass % cannot move from % to %', NEW.pass_no, OLD.status, NEW.status
            USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
        v_roles := CASE WHEN NEW.pass_type IN ('hostel_outing', 'hostel_home_leave')
                        THEN ARRAY['hostel_warden', 'principal']
                        ELSE ARRAY['teacher', 'class_teacher', 'hostel_warden', 'principal', 'campus_admin'] END;
        IF NOT EXISTS (
            SELECT 1
            FROM iam.user_role ur
            WHERE ur.app_user_id = NEW.approved_by_user_id
              AND ur.role_code = ANY (v_roles)
              AND (ur.campus_id IS NULL OR ur.campus_id = NEW.campus_id)
              AND ur.valid_from <= NEW.approved_at::date
              AND (ur.valid_to IS NULL OR ur.valid_to >= NEW.approved_at::date)
              AND (ur.revoked_at IS NULL OR ur.revoked_at > NEW.approved_at)) THEN
            RAISE EXCEPTION 'User % may not approve % gate passes on this campus (needs one of %)',
                            NEW.approved_by_user_id, NEW.pass_type, array_to_string(v_roles, ', ')
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    IF NEW.status = 'exited' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'exited') THEN
        IF NOT (tstzrange(NEW.out_from, NEW.valid_until, '[)') @> NEW.exited_at) THEN
            RAISE EXCEPTION 'Gate pass % is valid from % to %, not at %', NEW.pass_no, NEW.out_from, NEW.valid_until, NEW.exited_at
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.pickup_person_id IS NOT NULL AND NOT NEW.pickup_id_verified THEN
            RAISE EXCEPTION 'Gate pass %: verify the photo ID of the pickup person before the student leaves', NEW.pass_no
                USING ERRCODE = 'check_violation';
        END IF;
        NEW.exit_recorded_by_user_id := coalesce(NEW.exit_recorded_by_user_id, core.fn_current_user_id());
    END IF;

    IF NEW.status = 'returned' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'returned') THEN
        NEW.return_recorded_by_user_id := coalesce(NEW.return_recorded_by_user_id, core.fn_current_user_id());
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION visitor.tg_gate_pass_rules() IS 'BEFORE INSERT/UPDATE on gate_pass: student must be active and on the pass campus; status moves only along requested → approved/rejected/cancelled, approved → exited/cancelled/expired, exited → returned; approver must hold an approving role on the campus at approved_at (warden or principal for hostel passes); exit only inside the pass window and after the pickup ID check.';

CREATE TRIGGER trg_gate_pass_rules
    BEFORE INSERT OR UPDATE ON visitor.gate_pass
    FOR EACH ROW EXECUTE FUNCTION visitor.tg_gate_pass_rules();

-- -----------------------------------------------------------------------------
-- Cross-row rule: guest lecture campus and event window
-- -----------------------------------------------------------------------------
CREATE FUNCTION visitor.tg_guest_lecture_check() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_campus uuid;
    v_start  timestamptz;
    v_end    timestamptz;
BEGIN
    IF NEW.course_offering_id IS NOT NULL THEN
        SELECT o.campus_id INTO v_campus
        FROM academic.course_offering o
        WHERE o.course_offering_id = NEW.course_offering_id;
        IF v_campus IS DISTINCT FROM NEW.campus_id THEN
            RAISE EXCEPTION 'Course offering % is taught on another campus than the guest lecture', NEW.course_offering_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    IF NEW.event_id IS NOT NULL THEN
        SELECT e.campus_id, e.starts_at, e.ends_at INTO v_campus, v_start, v_end
        FROM events.event e
        WHERE e.event_id = NEW.event_id;
        IF v_campus IS NOT NULL AND v_campus <> NEW.campus_id THEN
            RAISE EXCEPTION 'Event % is held on another campus than the guest lecture', NEW.event_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.starts_at < v_start OR NEW.ends_at > v_end THEN
            RAISE EXCEPTION 'Guest lecture (% to %) lies outside event % (% to %)', NEW.starts_at, NEW.ends_at, NEW.event_id, v_start, v_end
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION visitor.tg_guest_lecture_check() IS 'BEFORE INSERT/UPDATE on guest_lecture: course offering and event must be on the lecture campus, and the lecture must lie within the event time window.';

CREATE TRIGGER trg_guest_lecture_check
    BEFORE INSERT OR UPDATE OF campus_id, course_offering_id, event_id, starts_at, ends_at ON visitor.guest_lecture
    FOR EACH ROW EXECUTE FUNCTION visitor.tg_guest_lecture_check();

-- -----------------------------------------------------------------------------
-- Views
-- -----------------------------------------------------------------------------
CREATE VIEW visitor.v_on_campus_now AS
SELECT v.visit_id,
       v.visit_no,
       v.campus_id,
       v.guest_id,
       gp.full_name                                AS guest_name,
       g.guest_type,
       g.organization_name,
       v.purpose,
       v.host_person_id,
       hp.full_name                                AS host_name,
       v.escort_person_id,
       v.badge_no,
       v.party_size,
       v.checked_in_at,
       (extract(epoch FROM now() - v.checked_in_at) / 60)::int AS minutes_on_campus,
       v.expected_until,
       (v.expected_until IS NOT NULL AND now() > v.expected_until) AS is_overstay,
       v.watchlist_id
FROM visitor.visit v
JOIN visitor.guest g ON g.guest_id = v.guest_id
JOIN people.person gp ON gp.person_id = g.person_id
LEFT JOIN people.person hp ON hp.person_id = v.host_person_id
WHERE v.status = 'checked_in';
COMMENT ON VIEW visitor.v_on_campus_now IS 'Guests currently on campus (checked in, not yet out) with host, badge, time on campus and overstay flag; the evacuation roll call and the front-desk board.';

CREATE VIEW visitor.v_gate_pass_board AS
SELECT gp.gate_pass_id,
       gp.pass_no,
       gp.campus_id,
       gp.student_id,
       sp.full_name           AS student_name,
       gp.pass_type,
       gp.status,
       gp.out_from,
       gp.valid_until,
       gp.pickup_person_id,
       pp.full_name           AS pickup_name,
       gp.approved_by_user_id,
       gp.verification_code
FROM visitor.gate_pass gp
JOIN sis.student s ON s.student_id = gp.student_id
JOIN people.person sp ON sp.person_id = s.person_id
LEFT JOIN people.person pp ON pp.person_id = gp.pickup_person_id
WHERE gp.status IN ('approved', 'exited')
   OR (gp.status = 'requested' AND gp.valid_until > now());
COMMENT ON VIEW visitor.v_gate_pass_board IS 'Open gate passes for the gate officer: approved passes waiting for exit, students out on a pass, and pending requests that are still valid.';

-- =============================================================================
-- 33 · audit — append-only row-change log and user activity log
-- Module doc: docs/modules/33-audit.md
-- Depends on: core (fn_current_user_id, fn_current_campus_id), iam (app_user,
--             read by the explorer view only).
-- audit.tg_row_change() is attached to the audited tables by 95_triggers.sql
-- (AFTER INSERT OR UPDATE OR DELETE, FOR EACH ROW, no arguments). Both log tables
-- use bigint identity keys (docs/01-conventions.md §3.4), have no foreign keys
-- (the log must outlive the rows it describes) and reject UPDATE, DELETE and
-- TRUNCATE. The actor comes from the session setting app.user_id.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- row_change_log — one row per audited INSERT, UPDATE or DELETE
-- -----------------------------------------------------------------------------
CREATE TABLE audit.row_change_log (
    row_change_log_id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    changed_at            timestamptz NOT NULL DEFAULT clock_timestamp(),
    transaction_id        bigint NOT NULL DEFAULT txid_current(),
    schema_name           text NOT NULL,
    table_name            text NOT NULL,
    operation             varchar(6) NOT NULL,
    row_pk                jsonb NOT NULL,
    row_id                text,
    old_data              jsonb,
    new_data              jsonb,
    changed_columns       text[],
    app_user_id           uuid,
    campus_id             uuid,
    request_id            text,
    db_user               text NOT NULL DEFAULT current_user,
    application_name      text DEFAULT nullif(current_setting('application_name', true), ''),
    client_addr           inet DEFAULT inet_client_addr(),
    CONSTRAINT ck_row_change_log_operation CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
    CONSTRAINT ck_row_change_log_images CHECK (
        (operation = 'INSERT' AND old_data IS NULL AND new_data IS NOT NULL)
     OR (operation = 'UPDATE' AND old_data IS NOT NULL AND new_data IS NOT NULL AND cardinality(changed_columns) > 0)
     OR (operation = 'DELETE' AND old_data IS NOT NULL AND new_data IS NULL)),
    CONSTRAINT ck_row_change_log_row_pk CHECK (jsonb_typeof(row_pk) = 'object')
);
COMMENT ON TABLE  audit.row_change_log IS 'Append-only history of every INSERT, UPDATE and DELETE on the audited tables (people, access, money, marks, health, discipline, gate passes, watchlist, canteen wallet, placement): who changed which row, when, in which transaction, with full old and new row images.';
COMMENT ON COLUMN audit.row_change_log.row_change_log_id IS 'Identity key; strictly increasing, so it also orders changes inside one transaction.';
COMMENT ON COLUMN audit.row_change_log.changed_at IS 'Wall-clock time of the change (clock_timestamp), not the transaction start.';
COMMENT ON COLUMN audit.row_change_log.transaction_id IS 'PostgreSQL transaction id (txid_current); groups the rows written by one API request or job.';
COMMENT ON COLUMN audit.row_change_log.operation IS 'INSERT, UPDATE or DELETE. Soft deletes appear as UPDATE with deleted_at in changed_columns.';
COMMENT ON COLUMN audit.row_change_log.row_pk IS 'Primary key of the changed row as a JSON object, e.g. {"student_id": "…"} or {"role_code": "teacher", "permission_code": "exam.mark.write"} for composite keys.';
COMMENT ON COLUMN audit.row_change_log.row_id IS 'Single-column primary key value as text (the uuid or code); NULL for composite keys. Used by the record history lookup.';
COMMENT ON COLUMN audit.row_change_log.old_data IS 'Row before the change (UPDATE, DELETE); secrets such as password_hash are replaced by "***".';
COMMENT ON COLUMN audit.row_change_log.new_data IS 'Row after the change (INSERT, UPDATE); secrets are replaced by "***".';
COMMENT ON COLUMN audit.row_change_log.changed_columns IS 'UPDATE only: columns whose value changed, sorted, without the housekeeping columns updated_at and updated_by. No-op updates are not logged.';
COMMENT ON COLUMN audit.row_change_log.app_user_id IS 'Acting iam.app_user from app.user_id (no FK, the log outlives users); NULL for system jobs, migrations and seed scripts.';
COMMENT ON COLUMN audit.row_change_log.campus_id IS 'Campus context of the request (app.campus_id, the X-Campus-Id header); no FK.';
COMMENT ON COLUMN audit.row_change_log.request_id IS 'API correlation id from app.request_id; links the change to the gateway access log and to audit.activity_log.';
COMMENT ON COLUMN audit.row_change_log.db_user IS 'Database role that executed the statement (the API role, a migration role or a DBA).';
CREATE INDEX ix_row_change_log_table ON audit.row_change_log (schema_name, table_name, changed_at DESC);
CREATE INDEX ix_row_change_log_row_id ON audit.row_change_log (row_id, changed_at DESC) WHERE row_id IS NOT NULL;
CREATE INDEX ix_row_change_log_app_user_id ON audit.row_change_log (app_user_id, changed_at DESC) WHERE app_user_id IS NOT NULL;
CREATE INDEX ix_row_change_log_transaction_id ON audit.row_change_log (transaction_id);
CREATE INDEX ix_row_change_log_changed_at_brin ON audit.row_change_log USING brin (changed_at);
CREATE INDEX ix_row_change_log_row_pk ON audit.row_change_log USING gin (row_pk jsonb_path_ops);

-- -----------------------------------------------------------------------------
-- activity_log — security-relevant user actions that are not row changes
-- -----------------------------------------------------------------------------
CREATE TABLE audit.activity_log (
    activity_log_id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    occurred_at           timestamptz NOT NULL DEFAULT clock_timestamp(),
    app_user_id           uuid,
    username              text,
    campus_id             uuid,
    activity_type         varchar(40) NOT NULL,
    outcome               varchar(10) NOT NULL DEFAULT 'success',
    module                varchar(30),
    object_type           text,
    object_id             text,
    target_app_user_id    uuid,
    description           text NOT NULL,
    details               jsonb NOT NULL DEFAULT '{}'::jsonb,
    ip_address            inet,
    user_agent            text,
    session_id            uuid,
    request_id            text,
    CONSTRAINT ck_activity_log_activity_type CHECK (activity_type IN (
        'login', 'login_failed', 'logout', 'mfa_challenge', 'password_change', 'password_reset',
        'account_locked', 'role_granted', 'role_revoked', 'permission_changed', 'impersonation_start',
        'impersonation_end', 'data_export', 'report_run', 'sensitive_record_viewed', 'bulk_import',
        'settings_changed', 'watchlist_hit')),
    CONSTRAINT ck_activity_log_outcome CHECK (outcome IN ('success', 'failure', 'denied')),
    CONSTRAINT ck_activity_log_actor
        CHECK (app_user_id IS NOT NULL OR activity_type IN ('login_failed', 'password_reset', 'account_locked', 'watchlist_hit')),
    CONSTRAINT ck_activity_log_login_failed CHECK (activity_type <> 'login_failed' OR (outcome = 'failure' AND username IS NOT NULL)),
    CONSTRAINT ck_activity_log_target CHECK (activity_type NOT IN ('role_granted', 'role_revoked') OR target_app_user_id IS NOT NULL),
    CONSTRAINT ck_activity_log_details CHECK (jsonb_typeof(details) = 'object')
);
COMMENT ON TABLE  audit.activity_log IS 'Append-only log of security-relevant user actions that are not row changes: logins and failed logins, role and permission changes, impersonation, data exports and report runs, views of sensitive records, watchlist hits at the front desk.';
COMMENT ON COLUMN audit.activity_log.app_user_id IS 'Acting user (no FK); NULL only for failed logins, password-reset requests, automatic lockouts and kiosk watchlist hits.';
COMMENT ON COLUMN audit.activity_log.username IS 'Username as typed or as it was at the time; kept for failed logins and for users later renamed or deleted.';
COMMENT ON COLUMN audit.activity_log.campus_id IS 'Campus context of the action (X-Campus-Id); no FK.';
COMMENT ON COLUMN audit.activity_log.activity_type IS 'login, login_failed, logout, mfa_challenge, password_change, password_reset, account_locked, role_granted, role_revoked, permission_changed, impersonation_start, impersonation_end, data_export, report_run, sensitive_record_viewed, bulk_import, settings_changed or watchlist_hit.';
COMMENT ON COLUMN audit.activity_log.outcome IS 'success, failure (e.g. wrong password) or denied (authorization refused, watchlist deny).';
COMMENT ON COLUMN audit.activity_log.module IS 'Schema of the business area involved (iam, finance, health, visitor …).';
COMMENT ON COLUMN audit.activity_log.object_type IS 'What was acted on: a table (iam.user_role), a report (report:fee_collection) or an export (export:students).';
COMMENT ON COLUMN audit.activity_log.object_id IS 'Key of the object as text (uuid, code or report run id).';
COMMENT ON COLUMN audit.activity_log.target_app_user_id IS 'User affected by the action (role granted to, password reset for, impersonated user); no FK.';
COMMENT ON COLUMN audit.activity_log.details IS 'Structured context, e.g. {"format": "xlsx", "row_count": 412, "filters": {...}} for exports or {"role_code": "teacher", "campus_id": "…"} for grants.';
COMMENT ON COLUMN audit.activity_log.session_id IS 'iam.user_session the action belongs to (no FK; sessions are purged, the log is kept).';
COMMENT ON COLUMN audit.activity_log.request_id IS 'API correlation id; same value as audit.row_change_log.request_id for the rows changed by the request.';
CREATE INDEX ix_activity_log_app_user_id ON audit.activity_log (app_user_id, occurred_at DESC) WHERE app_user_id IS NOT NULL;
CREATE INDEX ix_activity_log_activity_type ON audit.activity_log (activity_type, occurred_at DESC);
CREATE INDEX ix_activity_log_target_app_user_id ON audit.activity_log (target_app_user_id) WHERE target_app_user_id IS NOT NULL;
CREATE INDEX ix_activity_log_object ON audit.activity_log (object_type, object_id);
CREATE INDEX ix_activity_log_occurred_at_brin ON audit.activity_log USING brin (occurred_at);
CREATE INDEX ix_activity_log_failed_logins ON audit.activity_log (lower(username), occurred_at DESC) WHERE activity_type = 'login_failed';

-- -----------------------------------------------------------------------------
-- Generic row-change trigger function (attached in 95_triggers.sql)
-- -----------------------------------------------------------------------------
CREATE FUNCTION audit.tg_row_change() RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
    c_secret  constant text[] := ARRAY['password_hash', 'token_hash', 'mfa_secret', 'api_key_hash'];
    c_noise   constant text[] := ARRAY['updated_at', 'updated_by'];
    v_old     jsonb;
    v_new     jsonb;
    v_row     jsonb;
    v_pk_cols text[];
    v_pk      jsonb;
    v_changed text[];
BEGIN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        v_old := to_jsonb(OLD);
    END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        v_new := to_jsonb(NEW);
    END IF;

    IF TG_OP = 'UPDATE' THEN
        SELECT array_agg(n.key ORDER BY n.key) INTO v_changed
        FROM jsonb_each(v_new) AS n(key, value)
        WHERE n.value IS DISTINCT FROM v_old -> n.key
          AND n.key <> ALL (c_noise);
        IF v_changed IS NULL THEN
            RETURN NULL;                       -- no-op update: nothing to log
        END IF;
    END IF;

    SELECT array_agg(a.attname::text ORDER BY array_position(i.indkey::int2[], a.attnum))
      INTO v_pk_cols
    FROM pg_index i
    JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY (i.indkey::int2[])
    WHERE i.indrelid = TG_RELID
      AND i.indisprimary;

    v_row := coalesce(v_new, v_old);
    SELECT coalesce(jsonb_object_agg(k.col, v_row -> k.col), '{}'::jsonb) INTO v_pk
    FROM unnest(v_pk_cols) AS k(col);

    -- Never copy secrets into the log; keep the key so the change stays visible.
    SELECT v_old - c_secret || coalesce(jsonb_object_agg(s.col, to_jsonb('***'::text)), '{}'::jsonb)
      INTO v_old
    FROM unnest(c_secret) AS s(col)
    WHERE v_old ? s.col;
    SELECT v_new - c_secret || coalesce(jsonb_object_agg(s.col, to_jsonb('***'::text)), '{}'::jsonb)
      INTO v_new
    FROM unnest(c_secret) AS s(col)
    WHERE v_new ? s.col;

    INSERT INTO audit.row_change_log
        (schema_name, table_name, operation, row_pk, row_id, old_data, new_data, changed_columns,
         app_user_id, campus_id, request_id)
    VALUES
        (TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP, v_pk,
         CASE WHEN cardinality(v_pk_cols) = 1 THEN v_row ->> v_pk_cols[1] END,
         v_old, v_new, v_changed,
         core.fn_current_user_id(), core.fn_current_campus_id(),
         nullif(current_setting('app.request_id', true), ''));
    RETURN NULL;                               -- AFTER trigger: result ignored
END;
$$;
COMMENT ON FUNCTION audit.tg_row_change() IS 'AFTER INSERT/UPDATE/DELETE row trigger (no arguments, attached by 95_triggers.sql): writes old and new row images, primary key, changed columns, acting user (app.user_id), campus and request id to audit.row_change_log. Skips no-op updates and masks secret columns. SECURITY DEFINER so application roles need no INSERT right on the log.';

-- -----------------------------------------------------------------------------
-- Activity logging helper for the API and for other modules
-- -----------------------------------------------------------------------------
CREATE FUNCTION audit.fn_log_activity(
    p_activity_type       text,
    p_description         text,
    p_details             jsonb DEFAULT '{}'::jsonb,
    p_object_type         text DEFAULT NULL,
    p_object_id           text DEFAULT NULL,
    p_outcome             text DEFAULT 'success',
    p_target_app_user_id  uuid DEFAULT NULL,
    p_module              text DEFAULT NULL)
    RETURNS bigint
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
    v_id bigint;
BEGIN
    INSERT INTO audit.activity_log
        (app_user_id, campus_id, activity_type, outcome, module, object_type, object_id,
         target_app_user_id, description, details, session_id, request_id)
    VALUES
        (core.fn_current_user_id(), core.fn_current_campus_id(), p_activity_type, p_outcome, p_module,
         p_object_type, p_object_id, p_target_app_user_id, p_description, coalesce(p_details, '{}'::jsonb),
         nullif(current_setting('app.session_id', true), '')::uuid,
         nullif(current_setting('app.request_id', true), ''))
    RETURNING activity_log_id INTO v_id;
    RETURN v_id;
END;
$$;
COMMENT ON FUNCTION audit.fn_log_activity(text, text, jsonb, text, text, text, uuid, text) IS 'Appends one audit.activity_log row for the acting user (app.user_id), campus, session and request taken from the session settings; returns the new activity_log_id.';

-- -----------------------------------------------------------------------------
-- Record history lookup (the "History" tab of every detail screen)
-- -----------------------------------------------------------------------------
CREATE FUNCTION audit.fn_row_history(p_schema_name text, p_table_name text, p_row_id text)
    RETURNS SETOF audit.row_change_log
    LANGUAGE sql STABLE
AS $$
    SELECT l.*
    FROM audit.row_change_log l
    WHERE l.schema_name = p_schema_name
      AND l.table_name = p_table_name
      AND l.row_id = p_row_id
    ORDER BY l.row_change_log_id
$$;
COMMENT ON FUNCTION audit.fn_row_history(text, text, text) IS 'All logged changes of one row (single-column key), oldest first.';

-- -----------------------------------------------------------------------------
-- Append-only protection
-- -----------------------------------------------------------------------------
CREATE FUNCTION audit.tg_append_only() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION '%.% is append-only: % is not allowed', TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP
        USING ERRCODE = 'insufficient_privilege',
              HINT = 'Audit rows are never changed or removed; archive old partitions with a DBA procedure instead.';
END;
$$;
COMMENT ON FUNCTION audit.tg_append_only() IS 'BEFORE UPDATE/DELETE (row) and BEFORE TRUNCATE (statement) on the audit tables: always raises, so the logs are append-only even for the table owner.';

CREATE TRIGGER trg_row_change_log_append_only
    BEFORE UPDATE OR DELETE ON audit.row_change_log
    FOR EACH ROW EXECUTE FUNCTION audit.tg_append_only();
CREATE TRIGGER trg_row_change_log_no_truncate
    BEFORE TRUNCATE ON audit.row_change_log
    FOR EACH STATEMENT EXECUTE FUNCTION audit.tg_append_only();
CREATE TRIGGER trg_activity_log_append_only
    BEFORE UPDATE OR DELETE ON audit.activity_log
    FOR EACH ROW EXECUTE FUNCTION audit.tg_append_only();
CREATE TRIGGER trg_activity_log_no_truncate
    BEFORE TRUNCATE ON audit.activity_log
    FOR EACH STATEMENT EXECUTE FUNCTION audit.tg_append_only();

-- -----------------------------------------------------------------------------
-- Views
-- -----------------------------------------------------------------------------
CREATE VIEW audit.v_row_change_explorer AS
SELECT l.row_change_log_id,
       l.changed_at,
       l.transaction_id,
       l.schema_name,
       l.table_name,
       l.schema_name || '.' || l.table_name AS qualified_table,
       l.operation,
       l.row_id,
       l.row_pk,
       l.changed_columns,
       l.app_user_id,
       u.username,
       l.campus_id,
       l.request_id
FROM audit.row_change_log l
LEFT JOIN iam.app_user u ON u.app_user_id = l.app_user_id;
COMMENT ON VIEW audit.v_row_change_explorer IS 'Row-change log without the row images, with the actor username resolved; the list behind the row-change explorer (row images are fetched per entry).';

CREATE VIEW audit.v_failed_login_summary AS
SELECT lower(a.username)          AS username,
       count(*)                   AS failed_count,
       min(a.occurred_at)         AS first_failed_at,
       max(a.occurred_at)         AS last_failed_at,
       count(DISTINCT a.ip_address) AS distinct_ips
FROM audit.activity_log a
WHERE a.activity_type = 'login_failed'
  AND a.occurred_at >= now() - interval '24 hours'
GROUP BY lower(a.username);
COMMENT ON VIEW audit.v_failed_login_summary IS 'Failed logins per username over the last 24 hours with distinct source addresses; feeds the security dashboard and lockout reviews.';
-- =============================================================================
-- 34 · canteen — cafeteria outlets, menus, allergens, meal plans, wallets, orders
-- Module doc: docs/modules/34-canteen.md
-- Depends on: core (campus, room, vendor), people (person), iam (app_user,
-- user_role), hr (staff), academic (term), finance (fee_head, invoice, payment),
-- sis (student), health (medical_profile).
-- Every table it references lives in an earlier module, so no deferred FK is
-- needed. person_allergen is SENSITIVE (docs/01-conventions.md §7.10).
-- Hostel mess_menu stays the boarders' fixed mess plan; this module covers the
-- pay-per-item cafeterias open to every student, staff member and visitor.
-- Money moves only through wallet_transaction, an append-only ledger whose
-- trigger keeps wallet.balance_amount (core.amount, never negative) in step.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs (fixed workflow states, §6)
-- -----------------------------------------------------------------------------
CREATE TYPE canteen.order_status AS ENUM ('placed', 'preparing', 'ready', 'served', 'cancelled');
COMMENT ON TYPE canteen.order_status IS 'Kitchen workflow of a canteen order: placed -> preparing -> ready -> served; cancelled from any open state.';
CREATE TYPE canteen.order_channel AS ENUM ('pos', 'pre_order', 'kiosk');
COMMENT ON TYPE canteen.order_channel IS 'Where the order was keyed: pos (cashier counter), pre_order (student or parent app, for a later date), kiosk (self-service).';
CREATE TYPE canteen.payment_mode AS ENUM ('wallet', 'meal_plan', 'cash', 'card', 'complimentary');
COMMENT ON TYPE canteen.payment_mode IS 'How an order is settled: prepaid wallet, meal-plan redemption, cash, card (terminal reference required) or complimentary.';
CREATE TYPE canteen.wallet_status AS ENUM ('active', 'frozen', 'closed');
COMMENT ON TYPE canteen.wallet_status IS 'active = usable; frozen = top-ups and refunds only, no spending; closed = no movement (balance must be zero).';
CREATE TYPE canteen.wallet_txn_type AS ENUM ('top_up', 'purchase', 'refund', 'adjustment');
COMMENT ON TYPE canteen.wallet_txn_type IS 'Ledger movement kind: top_up (+, backed by finance.payment), purchase (-, an order), refund (+, an order), adjustment (+ or -, with a reason).';
CREATE TYPE canteen.subscription_status AS ENUM ('active', 'suspended', 'cancelled', 'expired');
COMMENT ON TYPE canteen.subscription_status IS 'Meal-plan subscription state; only active subscriptions can redeem meals.';
CREATE TYPE canteen.daily_menu_status AS ENUM ('draft', 'published', 'closed');
COMMENT ON TYPE canteen.daily_menu_status IS 'draft = being planned; published = visible and open for orders and pre-orders; closed = service over.';
CREATE TYPE canteen.allergy_severity AS ENUM ('mild', 'moderate', 'severe', 'anaphylaxis');
COMMENT ON TYPE canteen.allergy_severity IS 'Ordered severity of a person''s allergy; anaphylaxis is a hard sale block that no override can lift.';

-- -----------------------------------------------------------------------------
-- meal_period — L: breakfast, lunch, snacks, dinner
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.meal_period (
    meal_period_code    core.code PRIMARY KEY,
    name                text NOT NULL,
    default_start_time  time,
    default_end_time    time,
    sort_order          smallint NOT NULL DEFAULT 0,
    is_active           boolean NOT NULL DEFAULT true,
    created_at          timestamptz NOT NULL DEFAULT now(),
    created_by          uuid,
    updated_at          timestamptz NOT NULL DEFAULT now(),
    updated_by          uuid,
    CONSTRAINT ck_meal_period_times CHECK (default_end_time > default_start_time)
);
COMMENT ON TABLE  canteen.meal_period IS 'Lookup: service windows of the day (breakfast, morning snack, lunch, afternoon snack, dinner). Daily menus, weekly menu slots and meal plans are keyed by meal period.';
COMMENT ON COLUMN canteen.meal_period.default_start_time IS 'Usual opening time of the service window; outlets may differ.';
COMMENT ON COLUMN canteen.meal_period.default_end_time IS 'Usual closing time of the service window.';

-- -----------------------------------------------------------------------------
-- menu_category — L: hot meal, sandwich, beverage …
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.menu_category (
    menu_category_code  core.code PRIMARY KEY,
    name                text NOT NULL,
    description         text,
    sort_order          smallint NOT NULL DEFAULT 0,
    is_active           boolean NOT NULL DEFAULT true,
    created_at          timestamptz NOT NULL DEFAULT now(),
    created_by          uuid,
    updated_at          timestamptz NOT NULL DEFAULT now(),
    updated_by          uuid
);
COMMENT ON TABLE  canteen.menu_category IS 'Lookup: groups menu items on the POS keypad and on printed menus (hot meal, sandwich, salad, snack, fruit, dessert, beverage).';

-- -----------------------------------------------------------------------------
-- allergen — L: the major food allergens
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.allergen (
    allergen_code  core.code PRIMARY KEY,
    name           text NOT NULL,
    description    text,
    is_major       boolean NOT NULL DEFAULT true,
    sort_order     smallint NOT NULL DEFAULT 0,
    is_active      boolean NOT NULL DEFAULT true,
    created_at     timestamptz NOT NULL DEFAULT now(),
    created_by     uuid,
    updated_at     timestamptz NOT NULL DEFAULT now(),
    updated_by     uuid
);
COMMENT ON TABLE  canteen.allergen IS 'Lookup: food allergens declared on menu items and recorded against persons (peanut, tree nut, milk, egg, wheat, soy, fish, shellfish, sesame …).';
COMMENT ON COLUMN canteen.allergen.is_major IS 'True for allergens that labelling law requires to be declared (US FDA major food allergens, EU Annex II).';

-- -----------------------------------------------------------------------------
-- canteen_outlet — a cafeteria, kiosk or coffee bar on a campus
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.canteen_outlet (
    canteen_outlet_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    campus_id              uuid NOT NULL REFERENCES core.campus (campus_id),
    room_id                uuid NOT NULL REFERENCES core.room (room_id),
    code                   varchar(20) NOT NULL,
    name                   text NOT NULL,
    outlet_type            varchar(20) NOT NULL DEFAULT 'cafeteria',
    manager_staff_id       uuid REFERENCES hr.staff (staff_id),
    operator_vendor_id     uuid REFERENCES core.vendor (vendor_id),
    opening_time           time NOT NULL,
    closing_time           time NOT NULL,
    pre_order_cutoff_time  time,
    seating_capacity       smallint,
    contact_phone          core.phone,
    is_cash_accepted       boolean NOT NULL DEFAULT true,
    is_card_accepted       boolean NOT NULL DEFAULT true,
    is_wallet_accepted     boolean NOT NULL DEFAULT true,
    is_pre_order_enabled   boolean NOT NULL DEFAULT false,
    is_active              boolean NOT NULL DEFAULT true,
    notes                  text,
    created_at             timestamptz NOT NULL DEFAULT now(),
    created_by             uuid,
    updated_at             timestamptz NOT NULL DEFAULT now(),
    updated_by             uuid,
    CONSTRAINT uq_canteen_outlet_code UNIQUE (code),
    CONSTRAINT ck_canteen_outlet_type CHECK (outlet_type IN ('cafeteria', 'kiosk', 'coffee_bar', 'food_truck')),
    CONSTRAINT ck_canteen_outlet_hours CHECK (closing_time > opening_time),
    CONSTRAINT ck_canteen_outlet_seating CHECK (seating_capacity BETWEEN 0 AND 2000),
    CONSTRAINT ck_canteen_outlet_pre_order CHECK (NOT is_pre_order_enabled OR pre_order_cutoff_time IS NOT NULL)
);
COMMENT ON TABLE  canteen.canteen_outlet IS 'A food outlet on a campus (cafeteria, kiosk, coffee bar), run in-house or by a catering vendor, with opening hours and accepted payment modes.';
COMMENT ON COLUMN canteen.canteen_outlet.room_id IS 'Room the outlet occupies (core.room of type cafeteria).';
COMMENT ON COLUMN canteen.canteen_outlet.outlet_type IS 'cafeteria, kiosk, coffee_bar or food_truck.';
COMMENT ON COLUMN canteen.canteen_outlet.manager_staff_id IS 'Staff member accountable for the outlet (canteen_manager role); for vendor-run outlets the school-side liaison.';
COMMENT ON COLUMN canteen.canteen_outlet.operator_vendor_id IS 'Catering contractor that runs the outlet; NULL = run in-house by school staff.';
COMMENT ON COLUMN canteen.canteen_outlet.pre_order_cutoff_time IS 'Local time on the day before service after which pre-orders for the next day close; required when pre-orders are enabled.';
COMMENT ON COLUMN canteen.canteen_outlet.is_wallet_accepted IS 'True when the outlet accepts payment from the prepaid canteen wallet.';
COMMENT ON COLUMN canteen.canteen_outlet.is_pre_order_enabled IS 'True when students and parents may pre-order from the published daily menu.';
CREATE INDEX ix_canteen_outlet_campus_id ON canteen.canteen_outlet (campus_id);
CREATE INDEX ix_canteen_outlet_room_id ON canteen.canteen_outlet (room_id);
CREATE INDEX ix_canteen_outlet_manager_staff_id ON canteen.canteen_outlet (manager_staff_id) WHERE manager_staff_id IS NOT NULL;
CREATE INDEX ix_canteen_outlet_operator_vendor_id ON canteen.canteen_outlet (operator_vendor_id) WHERE operator_vendor_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- canteen_staff_assignment — who works at which outlet, and when
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.canteen_staff_assignment (
    canteen_staff_assignment_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    canteen_outlet_id            uuid NOT NULL REFERENCES canteen.canteen_outlet (canteen_outlet_id),
    staff_id                     uuid NOT NULL REFERENCES hr.staff (staff_id),
    duty_role                    varchar(20) NOT NULL,
    shift_start_time             time,
    shift_end_time               time,
    can_override_allergen        boolean NOT NULL DEFAULT false,
    valid_from                   date NOT NULL,
    valid_to                     date,
    validity                     daterange GENERATED ALWAYS AS (daterange(valid_from, valid_to, '[]')) STORED,
    notes                        text,
    created_at                   timestamptz NOT NULL DEFAULT now(),
    created_by                   uuid,
    updated_at                   timestamptz NOT NULL DEFAULT now(),
    updated_by                   uuid,
    CONSTRAINT ck_canteen_staff_assignment_duty_role
        CHECK (duty_role IN ('manager', 'supervisor', 'cashier', 'cook', 'server', 'kitchen_helper')),
    CONSTRAINT ck_canteen_staff_assignment_dates CHECK (valid_to >= valid_from),
    CONSTRAINT ck_canteen_staff_assignment_shift CHECK (shift_end_time > shift_start_time),
    CONSTRAINT ck_canteen_staff_assignment_override
        CHECK (NOT can_override_allergen OR duty_role IN ('manager', 'supervisor')),
    CONSTRAINT ex_canteen_staff_assignment_staff_overlap
        EXCLUDE USING gist (staff_id WITH =, validity WITH &&)
);
COMMENT ON TABLE  canteen.canteen_staff_assignment IS 'Posting of a staff member to an outlet for a validity range, with duty role and shift. A person works at one outlet at a time (ex_canteen_staff_assignment_staff_overlap).';
COMMENT ON COLUMN canteen.canteen_staff_assignment.duty_role IS 'manager, supervisor, cashier, cook, server or kitchen_helper; drives the POS and kitchen screens offered.';
COMMENT ON COLUMN canteen.canteen_staff_assignment.can_override_allergen IS 'Outlet-level permission to authorise a mild, moderate or severe allergen override at the POS; managers and supervisors only (ck_canteen_staff_assignment_override). The trigger also requires the canteen_manager role.';
COMMENT ON COLUMN canteen.canteen_staff_assignment.valid_to IS 'Last day of the posting; NULL = open-ended.';
COMMENT ON COLUMN canteen.canteen_staff_assignment.validity IS 'Generated: daterange(valid_from, valid_to, ''[]''); used by the staff overlap exclusion.';
CREATE INDEX ix_canteen_staff_assignment_canteen_outlet_id ON canteen.canteen_staff_assignment (canteen_outlet_id);

-- -----------------------------------------------------------------------------
-- menu_item — a dish or product an outlet sells
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.menu_item (
    menu_item_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    canteen_outlet_id   uuid NOT NULL REFERENCES canteen.canteen_outlet (canteen_outlet_id),
    menu_category_code  core.code NOT NULL REFERENCES canteen.menu_category (menu_category_code) ON UPDATE CASCADE,
    code                varchar(20) NOT NULL,
    name                text NOT NULL,
    description         text,
    ingredients         text,
    portion_size        varchar(40),
    price_amount        core.amount NOT NULL,
    calories_kcal       smallint,
    spice_level         smallint NOT NULL DEFAULT 0,
    is_vegetarian       boolean NOT NULL DEFAULT false,
    is_vegan            boolean NOT NULL DEFAULT false,
    is_halal            boolean NOT NULL DEFAULT false,
    is_active           boolean NOT NULL DEFAULT true,
    created_at          timestamptz NOT NULL DEFAULT now(),
    created_by          uuid,
    updated_at          timestamptz NOT NULL DEFAULT now(),
    updated_by          uuid,
    CONSTRAINT uq_menu_item_outlet_code UNIQUE (canteen_outlet_id, code),
    CONSTRAINT uq_menu_item_id_outlet UNIQUE (menu_item_id, canteen_outlet_id),
    CONSTRAINT ck_menu_item_vegan_is_vegetarian CHECK (NOT is_vegan OR is_vegetarian),
    CONSTRAINT ck_menu_item_calories CHECK (calories_kcal BETWEEN 0 AND 3000),
    CONSTRAINT ck_menu_item_spice_level CHECK (spice_level BETWEEN 0 AND 3)
);
COMMENT ON TABLE  canteen.menu_item IS 'A dish, snack or drink sold by one outlet, with its list price, dietary flags and declared allergens (menu_item_allergen).';
COMMENT ON COLUMN canteen.menu_item.code IS 'Short POS key code, unique within the outlet.';
COMMENT ON COLUMN canteen.menu_item.ingredients IS 'Full ingredient list as printed on the label; source for the allergen declaration.';
COMMENT ON COLUMN canteen.menu_item.price_amount IS 'List price per portion; a daily menu may set a different price for the day (daily_menu_item.price_amount).';
COMMENT ON COLUMN canteen.menu_item.spice_level IS '0 = not spicy … 3 = hot.';
COMMENT ON COLUMN canteen.menu_item.is_vegan IS 'No animal products; implies is_vegetarian (ck_menu_item_vegan_is_vegetarian).';
COMMENT ON COLUMN canteen.menu_item.is_halal IS 'Prepared to halal requirements (certified supplier, no pork or alcohol).';
COMMENT ON COLUMN canteen.menu_item.is_active IS 'False = withdrawn from sale; kept for order history.';
CREATE INDEX ix_menu_item_menu_category_code ON canteen.menu_item (menu_category_code);

-- -----------------------------------------------------------------------------
-- menu_item_allergen — J: allergens a menu item contains
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.menu_item_allergen (
    menu_item_id   uuid NOT NULL REFERENCES canteen.menu_item (menu_item_id) ON DELETE CASCADE,
    allergen_code  core.code NOT NULL REFERENCES canteen.allergen (allergen_code) ON UPDATE CASCADE,
    created_at     timestamptz NOT NULL DEFAULT now(),
    created_by     uuid,
    PRIMARY KEY (menu_item_id, allergen_code)
);
COMMENT ON TABLE  canteen.menu_item_allergen IS 'Junction: allergens declared for a menu item (contains or may contain). Matched against person_allergen at the POS by trg_canteen_order_line_guard.';
CREATE INDEX ix_menu_item_allergen_allergen_code ON canteen.menu_item_allergen (allergen_code);

-- -----------------------------------------------------------------------------
-- person_allergen — a person's food allergy (SENSITIVE)
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.person_allergen (
    person_allergen_id    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id             uuid NOT NULL REFERENCES people.person (person_id),
    allergen_code         core.code NOT NULL REFERENCES canteen.allergen (allergen_code) ON UPDATE CASCADE,
    medical_profile_id    uuid REFERENCES health.medical_profile (medical_profile_id),
    severity              canteen.allergy_severity NOT NULL,
    reaction              text,
    action_plan           text,
    is_active             boolean NOT NULL DEFAULT true,
    verified_on           date,
    verified_by_staff_id  uuid REFERENCES hr.staff (staff_id),
    notes                 text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_person_allergen_person_allergen UNIQUE (person_id, allergen_code),
    CONSTRAINT ck_person_allergen_verified CHECK ((verified_on IS NULL) = (verified_by_staff_id IS NULL))
);
COMMENT ON TABLE  canteen.person_allergen IS 'Structured food allergy of a person (student, staff or visitor): allergen, severity, reaction and action plan. Drives the POS allergy banner (v_person_dietary_flag) and the order-line allergen block. SENSITIVE.';
COMMENT ON COLUMN canteen.person_allergen.medical_profile_id IS 'Clinical record the allergy was taken from (health.medical_profile of the same person, checked by trg_person_allergen_profile_match); NULL = self-declared, not yet confirmed by the clinic.';
COMMENT ON COLUMN canteen.person_allergen.severity IS 'mild, moderate, severe or anaphylaxis. anaphylaxis blocks every sale of a matching item with no override; lower severities can be overridden by a canteen manager. SENSITIVE.';
COMMENT ON COLUMN canteen.person_allergen.reaction IS 'Typical reaction (hives, swelling, breathing difficulty …). SENSITIVE.';
COMMENT ON COLUMN canteen.person_allergen.action_plan IS 'What canteen staff do on exposure (call nurse, give auto-injector, call 911). SENSITIVE.';
COMMENT ON COLUMN canteen.person_allergen.is_active IS 'False = outgrown or recorded in error; kept for history and ignored by the POS checks.';
COMMENT ON COLUMN canteen.person_allergen.verified_on IS 'Date the school nurse confirmed the allergy against medical evidence; set together with verified_by_staff_id.';
CREATE INDEX ix_person_allergen_allergen_code ON canteen.person_allergen (allergen_code);
CREATE INDEX ix_person_allergen_medical_profile_id ON canteen.person_allergen (medical_profile_id) WHERE medical_profile_id IS NOT NULL;
CREATE INDEX ix_person_allergen_verified_by_staff_id ON canteen.person_allergen (verified_by_staff_id) WHERE verified_by_staff_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- weekly_menu — the planned menu of an outlet for a date range (usually a week)
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.weekly_menu (
    weekly_menu_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    canteen_outlet_id     uuid NOT NULL REFERENCES canteen.canteen_outlet (canteen_outlet_id),
    name                  text NOT NULL,
    valid_from            date NOT NULL,
    valid_to              date NOT NULL,
    validity              daterange GENERATED ALWAYS AS (daterange(valid_from, valid_to, '[]')) STORED,
    published_at          timestamptz,
    published_by_user_id  uuid REFERENCES iam.app_user (app_user_id),
    notes                 text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_weekly_menu_id_outlet UNIQUE (weekly_menu_id, canteen_outlet_id),
    CONSTRAINT ck_weekly_menu_dates CHECK (valid_to >= valid_from),
    CONSTRAINT ck_weekly_menu_length CHECK (valid_to - valid_from <= 34),
    CONSTRAINT ck_weekly_menu_published CHECK ((published_at IS NULL) = (published_by_user_id IS NULL)),
    CONSTRAINT ex_weekly_menu_outlet_overlap
        EXCLUDE USING gist (canteen_outlet_id WITH =, validity WITH &&)
);
COMMENT ON TABLE  canteen.weekly_menu IS 'Menu plan of an outlet for a date range (a week, or a rotation of up to five weeks): which items are offered per day of week and meal period. One plan per outlet per day (ex_weekly_menu_outlet_overlap). Daily menus are generated from it.';
COMMENT ON COLUMN canteen.weekly_menu.validity IS 'Generated: daterange(valid_from, valid_to, ''[]''); used by the outlet overlap exclusion.';
COMMENT ON COLUMN canteen.weekly_menu.published_at IS 'When the plan was published to parents and students; NULL = draft.';
CREATE INDEX ix_weekly_menu_published_by_user_id ON canteen.weekly_menu (published_by_user_id) WHERE published_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- weekly_menu_item — an item planned for a day of week and meal period
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.weekly_menu_item (
    weekly_menu_item_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    weekly_menu_id       uuid NOT NULL,
    canteen_outlet_id    uuid NOT NULL,
    menu_item_id         uuid NOT NULL,
    meal_period_code     core.code NOT NULL REFERENCES canteen.meal_period (meal_period_code) ON UPDATE CASCADE,
    day_of_week          core.day_of_week NOT NULL,
    planned_qty          smallint,
    sort_order           smallint NOT NULL DEFAULT 0,
    created_at           timestamptz NOT NULL DEFAULT now(),
    created_by           uuid,
    updated_at           timestamptz NOT NULL DEFAULT now(),
    updated_by           uuid,
    CONSTRAINT fk_weekly_menu_item_weekly_menu FOREIGN KEY (weekly_menu_id, canteen_outlet_id)
        REFERENCES canteen.weekly_menu (weekly_menu_id, canteen_outlet_id) ON DELETE CASCADE,
    CONSTRAINT fk_weekly_menu_item_menu_item FOREIGN KEY (menu_item_id, canteen_outlet_id)
        REFERENCES canteen.menu_item (menu_item_id, canteen_outlet_id),
    CONSTRAINT uq_weekly_menu_item_slot UNIQUE (weekly_menu_id, day_of_week, meal_period_code, menu_item_id),
    CONSTRAINT ck_weekly_menu_item_planned_qty CHECK (planned_qty BETWEEN 1 AND 5000)
);
COMMENT ON TABLE  canteen.weekly_menu_item IS 'An item planned in a weekly menu for one day of week and meal period. The composite FKs force the item and the plan to belong to the same outlet (§7.8).';
COMMENT ON COLUMN canteen.weekly_menu_item.canteen_outlet_id IS 'Redundant outlet key carried for the composite FKs to weekly_menu and menu_item.';
COMMENT ON COLUMN canteen.weekly_menu_item.day_of_week IS 'ISO day of week, 1 = Monday … 7 = Sunday.';
COMMENT ON COLUMN canteen.weekly_menu_item.planned_qty IS 'Portions the kitchen plans to prepare; copied to daily_menu_item.planned_qty. NULL = not limited.';
CREATE INDEX ix_weekly_menu_item_menu_item_id ON canteen.weekly_menu_item (menu_item_id);
CREATE INDEX ix_weekly_menu_item_meal_period_code ON canteen.weekly_menu_item (meal_period_code);

-- -----------------------------------------------------------------------------
-- daily_menu — the menu of one outlet for one date and meal period
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.daily_menu (
    daily_menu_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    canteen_outlet_id    uuid NOT NULL REFERENCES canteen.canteen_outlet (canteen_outlet_id),
    meal_period_code     core.code NOT NULL REFERENCES canteen.meal_period (meal_period_code) ON UPDATE CASCADE,
    menu_date            date NOT NULL,
    weekly_menu_id       uuid,
    status               canteen.daily_menu_status NOT NULL DEFAULT 'draft',
    pre_order_cutoff_at  timestamptz,
    published_at         timestamptz,
    closed_at            timestamptz,
    notes                text,
    created_at           timestamptz NOT NULL DEFAULT now(),
    created_by           uuid,
    updated_at           timestamptz NOT NULL DEFAULT now(),
    updated_by           uuid,
    CONSTRAINT uq_daily_menu_outlet_date_period UNIQUE (canteen_outlet_id, menu_date, meal_period_code),
    CONSTRAINT uq_daily_menu_id_outlet UNIQUE (daily_menu_id, canteen_outlet_id),
    CONSTRAINT fk_daily_menu_weekly_menu FOREIGN KEY (weekly_menu_id, canteen_outlet_id)
        REFERENCES canteen.weekly_menu (weekly_menu_id, canteen_outlet_id),
    CONSTRAINT ck_daily_menu_published CHECK (status = 'draft' OR published_at IS NOT NULL),
    CONSTRAINT ck_daily_menu_closed CHECK ((status = 'closed') = (closed_at IS NOT NULL)),
    CONSTRAINT ck_daily_menu_closed_after_published CHECK (closed_at >= published_at)
);
COMMENT ON TABLE  canteen.daily_menu IS 'Menu of one outlet for one date and meal period (one per outlet, date and period: uq_daily_menu_outlet_date_period). Orders and meal-plan redemptions point at it; sold quantities roll up into daily_menu_item.';
COMMENT ON COLUMN canteen.daily_menu.weekly_menu_id IS 'Weekly plan the day was generated from (same outlet, composite FK); NULL = planned ad hoc.';
COMMENT ON COLUMN canteen.daily_menu.status IS 'draft -> published (orders and pre-orders accepted) -> closed (service over). Only published menus take new orders (trg_canteen_order_validate).';
COMMENT ON COLUMN canteen.daily_menu.pre_order_cutoff_at IS 'Instant after which pre-orders for this menu are refused; derived from canteen_outlet.pre_order_cutoff_time on the previous day.';
CREATE INDEX ix_daily_menu_meal_period_code ON canteen.daily_menu (meal_period_code);
CREATE INDEX ix_daily_menu_weekly_menu_id ON canteen.daily_menu (weekly_menu_id) WHERE weekly_menu_id IS NOT NULL;
CREATE INDEX ix_daily_menu_menu_date ON canteen.daily_menu (menu_date);

-- -----------------------------------------------------------------------------
-- daily_menu_item — an item offered on a daily menu, with price and sales count
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.daily_menu_item (
    daily_menu_item_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_menu_id       uuid NOT NULL,
    canteen_outlet_id   uuid NOT NULL,
    menu_item_id        uuid NOT NULL,
    price_amount        core.amount NOT NULL,
    planned_qty         integer,
    sold_qty            integer NOT NULL DEFAULT 0,
    is_sold_out         boolean NOT NULL DEFAULT false,
    sort_order          smallint NOT NULL DEFAULT 0,
    created_at          timestamptz NOT NULL DEFAULT now(),
    created_by          uuid,
    updated_at          timestamptz NOT NULL DEFAULT now(),
    updated_by          uuid,
    CONSTRAINT fk_daily_menu_item_daily_menu FOREIGN KEY (daily_menu_id, canteen_outlet_id)
        REFERENCES canteen.daily_menu (daily_menu_id, canteen_outlet_id) ON DELETE CASCADE,
    CONSTRAINT fk_daily_menu_item_menu_item FOREIGN KEY (menu_item_id, canteen_outlet_id)
        REFERENCES canteen.menu_item (menu_item_id, canteen_outlet_id),
    CONSTRAINT uq_daily_menu_item_menu_item UNIQUE (daily_menu_id, menu_item_id),
    CONSTRAINT ck_daily_menu_item_planned_qty CHECK (planned_qty >= 0),
    CONSTRAINT ck_daily_menu_item_sold_qty CHECK (sold_qty >= 0),
    CONSTRAINT ck_daily_menu_item_sold_within_planned CHECK (planned_qty IS NULL OR sold_qty <= planned_qty)
);
COMMENT ON TABLE  canteen.daily_menu_item IS 'An item offered on a daily menu with the price of the day, planned portions and a running sold count. The composite FKs keep item and menu in the same outlet.';
COMMENT ON COLUMN canteen.daily_menu_item.canteen_outlet_id IS 'Redundant outlet key carried for the composite FKs to daily_menu and menu_item.';
COMMENT ON COLUMN canteen.daily_menu_item.price_amount IS 'Selling price for the day (defaults to menu_item.price_amount in the API); copied to the order line at sale.';
COMMENT ON COLUMN canteen.daily_menu_item.planned_qty IS 'Portions prepared; NULL = unlimited (packaged goods).';
COMMENT ON COLUMN canteen.daily_menu_item.sold_qty IS 'Maintained by trigger: sum of order-line quantities of non-cancelled orders on this menu. Cannot exceed planned_qty (ck_daily_menu_item_sold_within_planned), so the last portion cannot be sold twice; the API maps the violation to 409 sold out.';
COMMENT ON COLUMN canteen.daily_menu_item.is_sold_out IS 'Set by kitchen staff to stop sales early (e.g. a dish ran out before planned_qty); blocks new order lines.';
CREATE INDEX ix_daily_menu_item_menu_item_id ON canteen.daily_menu_item (menu_item_id);

-- -----------------------------------------------------------------------------
-- meal_plan — a prepaid term meal plan sold by an outlet
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.meal_plan (
    meal_plan_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    canteen_outlet_id  uuid NOT NULL REFERENCES canteen.canteen_outlet (canteen_outlet_id),
    term_id            uuid NOT NULL REFERENCES academic.term (term_id),
    fee_head_code      core.code NOT NULL DEFAULT 'meal_plan' REFERENCES finance.fee_head (fee_head_code) ON UPDATE CASCADE,
    code               varchar(30) NOT NULL,
    name               text NOT NULL,
    description        text,
    price_amount       core.amount NOT NULL,
    meals_per_day      smallint NOT NULL DEFAULT 1,
    valid_from         date NOT NULL,
    valid_to           date NOT NULL,
    is_active          boolean NOT NULL DEFAULT true,
    created_at         timestamptz NOT NULL DEFAULT now(),
    created_by         uuid,
    updated_at         timestamptz NOT NULL DEFAULT now(),
    updated_by         uuid,
    CONSTRAINT uq_meal_plan_term_code UNIQUE (term_id, code),
    CONSTRAINT ck_meal_plan_dates CHECK (valid_to >= valid_from),
    CONSTRAINT ck_meal_plan_meals_per_day CHECK (meals_per_day BETWEEN 1 AND 5)
);
COMMENT ON TABLE  canteen.meal_plan IS 'A prepaid meal plan of an outlet for an academic term (e.g. Term 1 lunch plan): price, covered meal periods (meal_plan_period) and validity inside the term (trg_meal_plan_term_range). Billed through finance under fee head meal_plan.';
COMMENT ON COLUMN canteen.meal_plan.fee_head_code IS 'Fee head used on the finance.invoice line that bills the plan (normally meal_plan).';
COMMENT ON COLUMN canteen.meal_plan.price_amount IS 'Price of the whole plan for the term, billed once per subscription.';
COMMENT ON COLUMN canteen.meal_plan.meals_per_day IS 'Maximum redemptions per day; one per covered meal period (uix_canteen_order_meal_redemption).';
COMMENT ON COLUMN canteen.meal_plan.valid_from IS 'First service day covered; must lie inside the term (trg_meal_plan_term_range).';
CREATE INDEX ix_meal_plan_canteen_outlet_id ON canteen.meal_plan (canteen_outlet_id);
CREATE INDEX ix_meal_plan_fee_head_code ON canteen.meal_plan (fee_head_code);

-- -----------------------------------------------------------------------------
-- meal_plan_period — J: meal periods a plan covers
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.meal_plan_period (
    meal_plan_id      uuid NOT NULL REFERENCES canteen.meal_plan (meal_plan_id) ON DELETE CASCADE,
    meal_period_code  core.code NOT NULL REFERENCES canteen.meal_period (meal_period_code) ON UPDATE CASCADE,
    created_at        timestamptz NOT NULL DEFAULT now(),
    created_by        uuid,
    PRIMARY KEY (meal_plan_id, meal_period_code)
);
COMMENT ON TABLE  canteen.meal_plan_period IS 'Junction: meal periods covered by a meal plan (e.g. lunch only, or breakfast and lunch). A redemption is accepted only for a covered period.';
CREATE INDEX ix_meal_plan_period_meal_period_code ON canteen.meal_plan_period (meal_period_code);

-- -----------------------------------------------------------------------------
-- meal_subscription — a person enrolled in a meal plan
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.meal_subscription (
    meal_subscription_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    meal_plan_id          uuid NOT NULL REFERENCES canteen.meal_plan (meal_plan_id),
    person_id             uuid NOT NULL REFERENCES people.person (person_id),
    invoice_id            uuid REFERENCES finance.invoice (invoice_id),
    status                canteen.subscription_status NOT NULL DEFAULT 'active',
    start_date            date NOT NULL,
    end_date              date NOT NULL,
    validity              daterange GENERATED ALWAYS AS (daterange(start_date, end_date, '[]')) STORED,
    cancelled_at          timestamptz,
    cancel_reason         text,
    notes                 text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_meal_subscription_id_person UNIQUE (meal_subscription_id, person_id),
    CONSTRAINT ck_meal_subscription_dates CHECK (end_date >= start_date),
    CONSTRAINT ck_meal_subscription_cancelled
        CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL) AND (status <> 'cancelled' OR cancel_reason IS NOT NULL)),
    CONSTRAINT ex_meal_subscription_person_overlap
        EXCLUDE USING gist (person_id WITH =, validity WITH &&) WHERE (status <> 'cancelled')
);
COMMENT ON TABLE  canteen.meal_subscription IS 'Enrollment of a person in a meal plan for a date range, billed by a finance.invoice. A person holds at most one live subscription on any day (ex_meal_subscription_person_overlap).';
COMMENT ON COLUMN canteen.meal_subscription.invoice_id IS 'Invoice that bills the plan to the student (fee head meal_plan); NULL for staff plans settled by payroll deduction. Must be billed to the same person (trg_meal_subscription_validity).';
COMMENT ON COLUMN canteen.meal_subscription.status IS 'active (redeemable), suspended (e.g. unpaid invoice), cancelled or expired.';
COMMENT ON COLUMN canteen.meal_subscription.start_date IS 'First covered day; must lie inside the plan validity (trg_meal_subscription_validity).';
COMMENT ON COLUMN canteen.meal_subscription.validity IS 'Generated: daterange(start_date, end_date, ''[]''); used by the person overlap exclusion.';
CREATE INDEX ix_meal_subscription_meal_plan_id ON canteen.meal_subscription (meal_plan_id);
CREATE INDEX ix_meal_subscription_invoice_id ON canteen.meal_subscription (invoice_id) WHERE invoice_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- wallet — prepaid canteen balance of a person (1:1)
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.wallet (
    wallet_id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id                 uuid NOT NULL REFERENCES people.person (person_id),
    balance_amount            core.amount NOT NULL DEFAULT 0,
    daily_limit_amount        core.amount,
    low_balance_alert_amount  core.amount,
    status                    canteen.wallet_status NOT NULL DEFAULT 'active',
    frozen_at                 timestamptz,
    frozen_reason             text,
    frozen_by_user_id         uuid REFERENCES iam.app_user (app_user_id),
    opened_on                 date NOT NULL DEFAULT current_date,
    last_txn_at               timestamptz,
    created_at                timestamptz NOT NULL DEFAULT now(),
    created_by                uuid,
    updated_at                timestamptz NOT NULL DEFAULT now(),
    updated_by                uuid,
    CONSTRAINT uq_wallet_person_id UNIQUE (person_id),
    CONSTRAINT uq_wallet_id_person UNIQUE (wallet_id, person_id),
    CONSTRAINT ck_wallet_frozen
        CHECK ((status = 'frozen') = (frozen_at IS NOT NULL) AND (status <> 'frozen' OR frozen_reason IS NOT NULL)),
    CONSTRAINT ck_wallet_closed_empty CHECK (status <> 'closed' OR balance_amount = 0),
    CONSTRAINT ck_wallet_daily_limit CHECK (daily_limit_amount > 0)
);
COMMENT ON TABLE  canteen.wallet IS 'Prepaid canteen wallet of a person (exactly one per person). The balance changes only through wallet_transaction (trg_wallet_guard_balance) and can never go negative (core.amount).';
COMMENT ON COLUMN canteen.wallet.balance_amount IS 'Current balance = sum of all wallet_transaction.txn_amount; maintained by trg_wallet_transaction_apply. Direct updates are rejected.';
COMMENT ON COLUMN canteen.wallet.daily_limit_amount IS 'Maximum net spend per calendar day (organization timezone), set by the guardian or the person; NULL = no limit. Enforced by trg_wallet_transaction_apply.';
COMMENT ON COLUMN canteen.wallet.low_balance_alert_amount IS 'When the balance falls below this amount a low-balance notification goes to the guardian (comms).';
COMMENT ON COLUMN canteen.wallet.status IS 'active, frozen (no spending; top-ups and refunds still allowed) or closed (no movement; balance must be zero).';
COMMENT ON COLUMN canteen.wallet.frozen_at IS 'When the wallet was frozen; set exactly while status = frozen, with a reason (ck_wallet_frozen).';
COMMENT ON COLUMN canteen.wallet.frozen_by_user_id IS 'Canteen manager, guardian or accountant who froze the wallet (lost card, dispute).';
COMMENT ON COLUMN canteen.wallet.last_txn_at IS 'Instant of the latest ledger movement; maintained by trigger.';
CREATE INDEX ix_wallet_frozen_by_user_id ON canteen.wallet (frozen_by_user_id) WHERE frozen_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- canteen_order — a sale or pre-order at an outlet
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.canteen_order (
    canteen_order_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_no              varchar(30) NOT NULL,
    canteen_outlet_id     uuid NOT NULL REFERENCES canteen.canteen_outlet (canteen_outlet_id),
    person_id             uuid NOT NULL REFERENCES people.person (person_id),
    daily_menu_id         uuid,
    channel               canteen.order_channel NOT NULL DEFAULT 'pos',
    payment_mode          canteen.payment_mode NOT NULL,
    wallet_id             uuid,
    meal_subscription_id  uuid,
    payment_reference     varchar(60),
    status                canteen.order_status NOT NULL DEFAULT 'placed',
    pickup_date           date NOT NULL DEFAULT current_date,
    total_amount          core.amount NOT NULL DEFAULT 0,
    ordered_at            timestamptz NOT NULL DEFAULT now(),
    preparing_at          timestamptz,
    ready_at              timestamptz,
    served_at             timestamptz,
    served_by_staff_id    uuid REFERENCES hr.staff (staff_id),
    cancelled_at          timestamptz,
    cancel_reason         text,
    placed_by_user_id     uuid REFERENCES iam.app_user (app_user_id),
    notes                 text,
    created_at            timestamptz NOT NULL DEFAULT now(),
    created_by            uuid,
    updated_at            timestamptz NOT NULL DEFAULT now(),
    updated_by            uuid,
    CONSTRAINT uq_canteen_order_order_no UNIQUE (order_no),
    CONSTRAINT uq_canteen_order_id_wallet UNIQUE (canteen_order_id, wallet_id),
    CONSTRAINT fk_canteen_order_daily_menu FOREIGN KEY (daily_menu_id, canteen_outlet_id)
        REFERENCES canteen.daily_menu (daily_menu_id, canteen_outlet_id),
    CONSTRAINT fk_canteen_order_wallet FOREIGN KEY (wallet_id, person_id)
        REFERENCES canteen.wallet (wallet_id, person_id),
    CONSTRAINT fk_canteen_order_meal_subscription FOREIGN KEY (meal_subscription_id, person_id)
        REFERENCES canteen.meal_subscription (meal_subscription_id, person_id),
    CONSTRAINT ck_canteen_order_wallet_mode CHECK ((payment_mode = 'wallet') = (wallet_id IS NOT NULL)),
    CONSTRAINT ck_canteen_order_meal_plan_mode
        CHECK ((payment_mode = 'meal_plan') = (meal_subscription_id IS NOT NULL)
               AND (payment_mode <> 'meal_plan' OR daily_menu_id IS NOT NULL)),
    CONSTRAINT ck_canteen_order_card_reference CHECK (payment_mode <> 'card' OR payment_reference IS NOT NULL),
    CONSTRAINT ck_canteen_order_meal_plan_free CHECK (payment_mode <> 'meal_plan' OR total_amount = 0 OR status = 'placed'),
    CONSTRAINT ck_canteen_order_served CHECK (status <> 'served' OR served_at IS NOT NULL),
    CONSTRAINT ck_canteen_order_cancelled
        CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL) AND (status <> 'cancelled' OR cancel_reason IS NOT NULL)),
    CONSTRAINT ck_canteen_order_milestones
        CHECK (preparing_at >= ordered_at AND ready_at >= ordered_at AND served_at >= ordered_at AND cancelled_at >= ordered_at)
);
COMMENT ON TABLE  canteen.canteen_order IS 'A sale at the POS or a pre-order for a later service, for one person at one outlet, settled by wallet, meal plan, cash, card or as complimentary. Kitchen workflow placed -> preparing -> ready -> served, logged in canteen_order_status_history.';
COMMENT ON COLUMN canteen.canteen_order.order_no IS 'Human-readable order number printed on the ticket (e.g. NC-20261019-0007).';
COMMENT ON COLUMN canteen.canteen_order.person_id IS 'Customer the food is for; drives the allergen check of every line.';
COMMENT ON COLUMN canteen.canteen_order.daily_menu_id IS 'Service (outlet + date + meal period) the order belongs to; same outlet by composite FK. Required for meal-plan redemptions; NULL for off-menu counter sales (drinks, packaged snacks).';
COMMENT ON COLUMN canteen.canteen_order.channel IS 'pos, pre_order or kiosk. Pre-orders need a published daily menu and must arrive before its pre_order_cutoff_at.';
COMMENT ON COLUMN canteen.canteen_order.payment_mode IS 'wallet (wallet_id required), meal_plan (meal_subscription_id and daily_menu_id required), cash, card (payment_reference required) or complimentary.';
COMMENT ON COLUMN canteen.canteen_order.wallet_id IS 'Wallet debited; the composite FK (wallet_id, person_id) guarantees it is the customer''s own wallet. A wallet order must have a matching purchase ledger row at commit (trg_canteen_order_wallet_settled).';
COMMENT ON COLUMN canteen.canteen_order.meal_subscription_id IS 'Meal-plan subscription redeemed; composite FK to the customer''s own subscription. One redemption per subscription per daily menu (uix_canteen_order_meal_redemption).';
COMMENT ON COLUMN canteen.canteen_order.payment_reference IS 'Card terminal authorisation code or receipt reference; mandatory for card payments (ck_canteen_order_card_reference).';
COMMENT ON COLUMN canteen.canteen_order.pickup_date IS 'Service date; equals the daily menu date. Later than the order date for pre-orders.';
COMMENT ON COLUMN canteen.canteen_order.total_amount IS 'Maintained by trigger: sum of canteen_order_line.line_amount. Meal-plan redemptions are priced at zero once served or in the kitchen queue.';
COMMENT ON COLUMN canteen.canteen_order.preparing_at IS 'When the kitchen started the order; set by trg_canteen_order_status_flow.';
COMMENT ON COLUMN canteen.canteen_order.ready_at IS 'When the order was ready for pickup.';
COMMENT ON COLUMN canteen.canteen_order.served_at IS 'When the order was handed over; required for status served.';
COMMENT ON COLUMN canteen.canteen_order.served_by_staff_id IS 'Counter staff member who handed the order over.';
COMMENT ON COLUMN canteen.canteen_order.placed_by_user_id IS 'Account that keyed the order: cashier at the POS, the student, or the guardian pre-ordering for a child.';
CREATE INDEX ix_canteen_order_canteen_outlet_id_ordered_at ON canteen.canteen_order (canteen_outlet_id, ordered_at DESC);
CREATE INDEX ix_canteen_order_person_id_ordered_at ON canteen.canteen_order (person_id, ordered_at DESC);
CREATE INDEX ix_canteen_order_daily_menu_id ON canteen.canteen_order (daily_menu_id) WHERE daily_menu_id IS NOT NULL;
CREATE INDEX ix_canteen_order_wallet_id ON canteen.canteen_order (wallet_id) WHERE wallet_id IS NOT NULL;
CREATE INDEX ix_canteen_order_served_by_staff_id ON canteen.canteen_order (served_by_staff_id) WHERE served_by_staff_id IS NOT NULL;
CREATE INDEX ix_canteen_order_placed_by_user_id ON canteen.canteen_order (placed_by_user_id) WHERE placed_by_user_id IS NOT NULL;
CREATE INDEX ix_canteen_order_queue ON canteen.canteen_order (canteen_outlet_id, pickup_date, status)
    WHERE status IN ('placed', 'preparing', 'ready');
CREATE UNIQUE INDEX uix_canteen_order_meal_redemption ON canteen.canteen_order (meal_subscription_id, daily_menu_id)
    WHERE meal_subscription_id IS NOT NULL AND status <> 'cancelled';

-- -----------------------------------------------------------------------------
-- canteen_order_line — an item on an order, with any allergen override
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.canteen_order_line (
    canteen_order_line_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    canteen_order_id              uuid NOT NULL REFERENCES canteen.canteen_order (canteen_order_id) ON DELETE CASCADE,
    line_no                       smallint NOT NULL,
    menu_item_id                  uuid NOT NULL REFERENCES canteen.menu_item (menu_item_id),
    quantity                      smallint NOT NULL DEFAULT 1,
    unit_price_amount             core.amount NOT NULL,
    line_amount                   numeric(12,2) GENERATED ALWAYS AS (quantity * unit_price_amount) STORED,
    special_instructions          text,
    allergen_warning              text,
    allergen_override_by_user_id  uuid REFERENCES iam.app_user (app_user_id),
    allergen_override_reason      text,
    allergen_override_at          timestamptz,
    created_at                    timestamptz NOT NULL DEFAULT now(),
    created_by                    uuid,
    updated_at                    timestamptz NOT NULL DEFAULT now(),
    updated_by                    uuid,
    CONSTRAINT uq_canteen_order_line_line_no UNIQUE (canteen_order_id, line_no),
    CONSTRAINT ck_canteen_order_line_quantity CHECK (quantity BETWEEN 1 AND 20),
    CONSTRAINT ck_canteen_order_line_line_no CHECK (line_no >= 1),
    CONSTRAINT ck_canteen_order_line_override_pair
        CHECK (num_nonnulls(allergen_override_by_user_id, allergen_override_reason, allergen_override_at) IN (0, 3))
);
COMMENT ON TABLE  canteen.canteen_order_line IS 'An item on a canteen order. trg_canteen_order_line_guard blocks an item that contains an allergen of the customer unless a canteen manager records an override (never for anaphylaxis); the API answers 409.';
COMMENT ON COLUMN canteen.canteen_order_line.quantity IS 'Portions, 1 to 20 per line (ck_canteen_order_line_quantity).';
COMMENT ON COLUMN canteen.canteen_order_line.unit_price_amount IS 'Price per portion at the time of sale (daily_menu_item.price_amount or menu_item.price_amount); 0 for meal-plan redemptions.';
COMMENT ON COLUMN canteen.canteen_order_line.line_amount IS 'Generated: quantity x unit_price_amount; rolled up into canteen_order.total_amount.';
COMMENT ON COLUMN canteen.canteen_order_line.allergen_warning IS 'Filled by trigger: matching allergens found for the customer when the line was keyed (kept as evidence even when overridden).';
COMMENT ON COLUMN canteen.canteen_order_line.allergen_override_by_user_id IS 'Canteen manager who authorised selling an item that matches a mild, moderate or severe allergy of the customer; set together with reason and time (ck_canteen_order_line_override_pair).';
COMMENT ON COLUMN canteen.canteen_order_line.allergen_override_reason IS 'Why the sale was allowed, e.g. guardian confirmed in writing that a trace-level ingredient is tolerated.';
CREATE INDEX ix_canteen_order_line_menu_item_id ON canteen.canteen_order_line (menu_item_id);
CREATE INDEX ix_canteen_order_line_allergen_override_by_user_id ON canteen.canteen_order_line (allergen_override_by_user_id)
    WHERE allergen_override_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- canteen_order_status_history — append-only log of order status changes
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.canteen_order_status_history (
    canteen_order_status_history_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    canteen_order_id                 uuid NOT NULL REFERENCES canteen.canteen_order (canteen_order_id) ON DELETE CASCADE,
    from_status                      canteen.order_status,
    to_status                        canteen.order_status NOT NULL,
    changed_at                       timestamptz NOT NULL DEFAULT now(),
    changed_by_user_id               uuid REFERENCES iam.app_user (app_user_id),
    note                             text,
    created_at                       timestamptz NOT NULL DEFAULT now(),
    created_by                       uuid,
    CONSTRAINT ck_canteen_order_status_history_change CHECK (from_status IS DISTINCT FROM to_status)
);
COMMENT ON TABLE  canteen.canteen_order_status_history IS 'Append-only log of every status change of a canteen order, written by trg_canteen_order_status_log; from_status NULL = order placed. Feeds kitchen service-time KPIs.';
COMMENT ON COLUMN canteen.canteen_order_status_history.changed_at IS 'When the change happened: the milestone timestamp of the order (ordered_at, preparing_at, ready_at, served_at, cancelled_at).';
COMMENT ON COLUMN canteen.canteen_order_status_history.changed_by_user_id IS 'Account that made the change (app.user_id of the transaction).';
CREATE INDEX ix_canteen_order_status_history_canteen_order_id ON canteen.canteen_order_status_history (canteen_order_id, changed_at);
CREATE INDEX ix_canteen_order_status_history_changed_by_user_id ON canteen.canteen_order_status_history (changed_by_user_id)
    WHERE changed_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- wallet_transaction — append-only wallet ledger
-- -----------------------------------------------------------------------------
CREATE TABLE canteen.wallet_transaction (
    wallet_transaction_id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id                       uuid NOT NULL REFERENCES canteen.wallet (wallet_id),
    txn_type                        canteen.wallet_txn_type NOT NULL,
    txn_amount                      numeric(12,2) NOT NULL,
    balance_after_amount            core.amount NOT NULL DEFAULT 0,
    payment_id                      uuid REFERENCES finance.payment (payment_id),
    canteen_order_id                uuid,
    reverses_wallet_transaction_id  uuid REFERENCES canteen.wallet_transaction (wallet_transaction_id),
    txn_at                          timestamptz NOT NULL DEFAULT now(),
    description                     text,
    performed_by_user_id            uuid REFERENCES iam.app_user (app_user_id),
    created_at                      timestamptz NOT NULL DEFAULT now(),
    created_by                      uuid,
    CONSTRAINT fk_wallet_transaction_canteen_order FOREIGN KEY (canteen_order_id, wallet_id)
        REFERENCES canteen.canteen_order (canteen_order_id, wallet_id),
    CONSTRAINT ck_wallet_transaction_sign
        CHECK ((txn_type IN ('top_up', 'refund') AND txn_amount > 0)
            OR (txn_type = 'purchase' AND txn_amount < 0)
            OR (txn_type = 'adjustment' AND txn_amount <> 0)),
    CONSTRAINT ck_wallet_transaction_payment CHECK ((txn_type = 'top_up') = (payment_id IS NOT NULL)),
    CONSTRAINT ck_wallet_transaction_order CHECK ((txn_type IN ('purchase', 'refund')) = (canteen_order_id IS NOT NULL)),
    CONSTRAINT ck_wallet_transaction_adjustment CHECK (txn_type <> 'adjustment' OR description IS NOT NULL),
    CONSTRAINT ck_wallet_transaction_reversal CHECK (reverses_wallet_transaction_id IS NULL OR txn_type = 'adjustment')
);
COMMENT ON TABLE  canteen.wallet_transaction IS 'Append-only ledger of a wallet: top-ups (backed by a completed finance.payment with purpose wallet_top_up), purchases and refunds (linked to an order) and manual adjustments. Rows are never updated or deleted; corrections are compensating rows. trg_wallet_transaction_apply locks the wallet, enforces status and daily limit and updates the balance.';
COMMENT ON COLUMN canteen.wallet_transaction.txn_amount IS 'Signed amount: positive credits (top_up, refund, adjustment), negative debits (purchase, adjustment) (ck_wallet_transaction_sign).';
COMMENT ON COLUMN canteen.wallet_transaction.balance_after_amount IS 'Wallet balance after this movement; computed by trg_wallet_transaction_apply (any supplied value is overwritten).';
COMMENT ON COLUMN canteen.wallet_transaction.payment_id IS 'finance.payment that funded a top-up; one ledger row per payment (uix_wallet_transaction_payment). Purpose must be wallet_top_up, status completed, amount equal.';
COMMENT ON COLUMN canteen.wallet_transaction.canteen_order_id IS 'Order paid (purchase) or refunded (refund); the composite FK (canteen_order_id, wallet_id) forces the order to be paid from this wallet. One purchase row per order (uix_wallet_transaction_purchase).';
COMMENT ON COLUMN canteen.wallet_transaction.reverses_wallet_transaction_id IS 'Ledger row an adjustment corrects (e.g. a duplicate manual credit).';
COMMENT ON COLUMN canteen.wallet_transaction.txn_at IS 'Business time of the movement; the daily limit is evaluated per calendar day of txn_at in the organization timezone.';
COMMENT ON COLUMN canteen.wallet_transaction.performed_by_user_id IS 'Cashier, guardian, student or accountant whose action created the row.';
CREATE INDEX ix_wallet_transaction_wallet_id_txn_at ON canteen.wallet_transaction (wallet_id, txn_at DESC);
CREATE INDEX ix_wallet_transaction_canteen_order_id ON canteen.wallet_transaction (canteen_order_id) WHERE canteen_order_id IS NOT NULL;
CREATE INDEX ix_wallet_transaction_reverses_wallet_transaction_id ON canteen.wallet_transaction (reverses_wallet_transaction_id)
    WHERE reverses_wallet_transaction_id IS NOT NULL;
CREATE INDEX ix_wallet_transaction_performed_by_user_id ON canteen.wallet_transaction (performed_by_user_id)
    WHERE performed_by_user_id IS NOT NULL;
CREATE UNIQUE INDEX uix_wallet_transaction_payment ON canteen.wallet_transaction (payment_id)
    WHERE payment_id IS NOT NULL;
CREATE UNIQUE INDEX uix_wallet_transaction_purchase ON canteen.wallet_transaction (canteen_order_id)
    WHERE txn_type = 'purchase';

-- =============================================================================
-- View: dietary flag per person — drives the red POS allergy banner (§13 rule 6)
-- =============================================================================
CREATE VIEW canteen.v_person_dietary_flag AS
SELECT p.person_id,
       p.full_name,
       string_agg(pa.allergen_code, ',' ORDER BY a.sort_order, pa.allergen_code)  AS allergen_codes,
       string_agg(a.name, ', ' ORDER BY a.sort_order, pa.allergen_code)           AS allergen_names,
       max(pa.severity)                                                           AS max_severity,
       coalesce(bool_or(pa.severity = 'anaphylaxis'), false)                      AS has_anaphylaxis,
       mp.dietary_restrictions,
       CASE
           WHEN bool_or(pa.severity = 'anaphylaxis') THEN 'anaphylaxis'
           WHEN count(pa.person_allergen_id) > 0 THEN 'allergy'
           ELSE 'diet'
       END                                                                        AS alert_level,
       concat_ws(' · ',
           CASE WHEN count(pa.person_allergen_id) > 0
                THEN upper(max(pa.severity)::text) || ': ' || string_agg(a.name, ', ' ORDER BY a.sort_order, pa.allergen_code)
           END,
           mp.dietary_restrictions)                                               AS dietary_summary
FROM people.person p
LEFT JOIN canteen.person_allergen pa ON pa.person_id = p.person_id AND pa.is_active
LEFT JOIN canteen.allergen a ON a.allergen_code = pa.allergen_code
LEFT JOIN health.medical_profile mp ON mp.person_id = p.person_id
WHERE p.deleted_at IS NULL
  AND (pa.person_allergen_id IS NOT NULL OR mp.dietary_restrictions IS NOT NULL)
GROUP BY p.person_id, p.full_name, mp.dietary_restrictions;
COMMENT ON VIEW canteen.v_person_dietary_flag IS 'One row per person with an active food allergy or a dietary restriction: allergen codes and names, max severity, has_anaphylaxis, the health.medical_profile dietary restrictions and a one-line dietary_summary. Bound to div.wf-allergy on every screen that sells or serves food (POS, kitchen pickup, hostel mess, event catering). Reads SENSITIVE data: canteen and clinic roles only.';

-- =============================================================================
-- Functions and triggers (business rules, §7.7)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- person_allergen: the linked medical profile must be the same person's
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_person_allergen_profile_match() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.medical_profile_id IS NOT NULL
       AND NOT EXISTS (SELECT 1
                       FROM health.medical_profile mp
                       WHERE mp.medical_profile_id = NEW.medical_profile_id
                         AND mp.person_id = NEW.person_id) THEN
        RAISE EXCEPTION 'person_allergen: medical profile % belongs to another person', NEW.medical_profile_id;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION canteen.tg_person_allergen_profile_match() IS 'BEFORE INSERT/UPDATE on person_allergen: the source health.medical_profile must belong to the same person.';

CREATE TRIGGER trg_person_allergen_profile_match
    BEFORE INSERT OR UPDATE OF person_id, medical_profile_id ON canteen.person_allergen
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_person_allergen_profile_match();

-- -----------------------------------------------------------------------------
-- meal_plan: validity inside the academic term, outlet on the term's campus
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_meal_plan_term_range() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_term_start   date;
    v_term_end     date;
    v_term_campus  uuid;
    v_campus       uuid;
BEGIN
    SELECT t.start_date, t.end_date, t.campus_id
      INTO v_term_start, v_term_end, v_term_campus
      FROM academic.term t
     WHERE t.term_id = NEW.term_id;
    IF NEW.valid_from < v_term_start OR NEW.valid_to > v_term_end THEN
        RAISE EXCEPTION 'meal plan %: validity % to % lies outside its term (% to %)',
            NEW.code, NEW.valid_from, NEW.valid_to, v_term_start, v_term_end;
    END IF;
    SELECT o.campus_id INTO v_campus FROM canteen.canteen_outlet o WHERE o.canteen_outlet_id = NEW.canteen_outlet_id;
    IF v_term_campus IS NOT NULL AND v_term_campus <> v_campus THEN
        RAISE EXCEPTION 'meal plan %: the term belongs to another campus than the outlet', NEW.code;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION canteen.tg_meal_plan_term_range() IS 'BEFORE INSERT/UPDATE on meal_plan: valid_from..valid_to must lie inside academic.term, and a campus-specific term must be on the outlet''s campus.';

CREATE TRIGGER trg_meal_plan_term_range
    BEFORE INSERT OR UPDATE OF term_id, canteen_outlet_id, valid_from, valid_to ON canteen.meal_plan
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_meal_plan_term_range();

-- -----------------------------------------------------------------------------
-- meal_subscription: inside the plan validity, plan active, invoice of the person
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_meal_subscription_validity() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_plan_from    date;
    v_plan_to      date;
    v_plan_active  boolean;
    v_inv_person   uuid;
    v_inv_status   text;
BEGIN
    SELECT mp.valid_from, mp.valid_to, mp.is_active
      INTO v_plan_from, v_plan_to, v_plan_active
      FROM canteen.meal_plan mp
     WHERE mp.meal_plan_id = NEW.meal_plan_id;
    IF NEW.start_date < v_plan_from OR NEW.end_date > v_plan_to THEN
        RAISE EXCEPTION 'meal subscription: % to % lies outside the meal plan validity (% to %)',
            NEW.start_date, NEW.end_date, v_plan_from, v_plan_to;
    END IF;
    IF TG_OP = 'INSERT' AND NOT v_plan_active THEN
        RAISE EXCEPTION 'meal subscription: meal plan % is no longer offered', NEW.meal_plan_id;
    END IF;
    IF NEW.invoice_id IS NOT NULL THEN
        SELECT s.person_id, i.status::text
          INTO v_inv_person, v_inv_status
          FROM finance.invoice i
          JOIN sis.student s ON s.student_id = i.student_id
         WHERE i.invoice_id = NEW.invoice_id;
        IF v_inv_person IS DISTINCT FROM NEW.person_id THEN
            RAISE EXCEPTION 'meal subscription: invoice % is billed to another student', NEW.invoice_id;
        END IF;
        IF v_inv_status = 'cancelled' AND NEW.status = 'active' THEN
            RAISE EXCEPTION 'meal subscription: invoice % is cancelled', NEW.invoice_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION canteen.tg_meal_subscription_validity() IS 'BEFORE INSERT/UPDATE on meal_subscription: dates inside the plan validity, plan still offered, and the billing invoice belongs to the subscriber''s student record and is not cancelled.';

CREATE TRIGGER trg_meal_subscription_validity
    BEFORE INSERT OR UPDATE OF meal_plan_id, person_id, invoice_id, start_date, end_date, status ON canteen.meal_subscription
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_meal_subscription_validity();

-- -----------------------------------------------------------------------------
-- wallet: the balance is written by the ledger trigger only
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_wallet_guard_balance() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.balance_amount <> 0 THEN
            RAISE EXCEPTION 'wallet: a wallet opens with a zero balance; credit it with a top_up wallet_transaction';
        END IF;
    ELSIF NEW.balance_amount IS DISTINCT FROM OLD.balance_amount AND pg_trigger_depth() < 2 THEN
        RAISE EXCEPTION 'wallet %: balance_amount is maintained by canteen.wallet_transaction only', NEW.wallet_id;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION canteen.tg_wallet_guard_balance() IS 'BEFORE INSERT/UPDATE OF balance_amount on wallet: new wallets start at zero, and the balance may only be changed from inside trg_wallet_transaction_apply (trigger depth 2).';

CREATE TRIGGER trg_wallet_guard_balance
    BEFORE INSERT OR UPDATE OF balance_amount ON canteen.wallet
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_wallet_guard_balance();

-- -----------------------------------------------------------------------------
-- Helper: recompute sold_qty of daily menu items from live order lines
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.fn_refresh_sold_qty(p_daily_menu_id uuid, p_menu_item_id uuid DEFAULT NULL) RETURNS void
    LANGUAGE sql
AS $$
    UPDATE canteen.daily_menu_item dmi
       SET sold_qty = (SELECT coalesce(sum(l.quantity), 0)
                       FROM canteen.canteen_order_line l
                       JOIN canteen.canteen_order o ON o.canteen_order_id = l.canteen_order_id
                       WHERE o.daily_menu_id = dmi.daily_menu_id
                         AND l.menu_item_id = dmi.menu_item_id
                         AND o.status <> 'cancelled')
     WHERE dmi.daily_menu_id = p_daily_menu_id
       AND (p_menu_item_id IS NULL OR dmi.menu_item_id = p_menu_item_id);
$$;
COMMENT ON FUNCTION canteen.fn_refresh_sold_qty(uuid, uuid) IS 'Recomputes daily_menu_item.sold_qty for one daily menu (optionally one item) from the lines of its non-cancelled orders; ck_daily_menu_item_sold_within_planned rejects over-selling.';

-- -----------------------------------------------------------------------------
-- canteen_order: outlet, menu, pre-order cutoff, meal-plan and wallet checks
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_canteen_order_validate() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_outlet_active   boolean;
    v_cash_ok         boolean;
    v_card_ok         boolean;
    v_wallet_ok       boolean;
    v_pre_order_ok    boolean;
    v_menu_date       date;
    v_menu_period     text;
    v_menu_status     text;
    v_menu_cutoff     timestamptz;
    v_sub_status      text;
    v_sub_plan        uuid;
    v_sub_from        date;
    v_sub_to          date;
    v_sub_outlet      uuid;
    v_wallet_status   text;
BEGIN
    SELECT o.is_active, o.is_cash_accepted, o.is_card_accepted, o.is_wallet_accepted, o.is_pre_order_enabled
      INTO v_outlet_active, v_cash_ok, v_card_ok, v_wallet_ok, v_pre_order_ok
      FROM canteen.canteen_outlet o
     WHERE o.canteen_outlet_id = NEW.canteen_outlet_id;
    IF TG_OP = 'INSERT' AND NOT v_outlet_active THEN
        RAISE EXCEPTION 'canteen order %: the outlet is closed', NEW.order_no;
    END IF;
    IF (NEW.payment_mode = 'cash' AND NOT v_cash_ok) OR (NEW.payment_mode = 'card' AND NOT v_card_ok)
       OR (NEW.payment_mode = 'wallet' AND NOT v_wallet_ok) THEN
        RAISE EXCEPTION 'canteen order %: the outlet does not accept payment mode %', NEW.order_no, NEW.payment_mode;
    END IF;
    IF NEW.channel = 'pre_order' AND NOT v_pre_order_ok THEN
        RAISE EXCEPTION 'canteen order %: the outlet does not take pre-orders', NEW.order_no;
    END IF;

    IF NEW.daily_menu_id IS NOT NULL THEN
        SELECT dm.menu_date, dm.meal_period_code, dm.status::text, dm.pre_order_cutoff_at
          INTO v_menu_date, v_menu_period, v_menu_status, v_menu_cutoff
          FROM canteen.daily_menu dm
         WHERE dm.daily_menu_id = NEW.daily_menu_id;
        IF v_menu_date <> NEW.pickup_date THEN
            RAISE EXCEPTION 'canteen order %: pickup date % differs from the daily menu date %', NEW.order_no, NEW.pickup_date, v_menu_date;
        END IF;
        IF TG_OP = 'INSERT' AND v_menu_status <> 'published' THEN
            RAISE EXCEPTION 'canteen order %: the daily menu is % and takes no orders', NEW.order_no, v_menu_status;
        END IF;
        IF TG_OP = 'INSERT' AND NEW.channel = 'pre_order' AND NEW.ordered_at > v_menu_cutoff THEN
            RAISE EXCEPTION 'canteen order %: pre-orders for this menu closed at %', NEW.order_no, v_menu_cutoff;
        END IF;
    END IF;

    IF NEW.payment_mode = 'meal_plan' THEN
        SELECT ms.status::text, ms.meal_plan_id, ms.start_date, ms.end_date, mp.canteen_outlet_id
          INTO v_sub_status, v_sub_plan, v_sub_from, v_sub_to, v_sub_outlet
          FROM canteen.meal_subscription ms
          JOIN canteen.meal_plan mp ON mp.meal_plan_id = ms.meal_plan_id
         WHERE ms.meal_subscription_id = NEW.meal_subscription_id;
        IF v_sub_status <> 'active' THEN
            RAISE EXCEPTION 'canteen order %: meal subscription is %', NEW.order_no, v_sub_status;
        END IF;
        IF NEW.pickup_date < v_sub_from OR NEW.pickup_date > v_sub_to THEN
            RAISE EXCEPTION 'canteen order %: meal subscription does not cover %', NEW.order_no, NEW.pickup_date;
        END IF;
        IF v_sub_outlet <> NEW.canteen_outlet_id THEN
            RAISE EXCEPTION 'canteen order %: the meal plan is not valid at this outlet', NEW.order_no;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM canteen.meal_plan_period mpp
                       WHERE mpp.meal_plan_id = v_sub_plan AND mpp.meal_period_code = v_menu_period) THEN
            RAISE EXCEPTION 'canteen order %: the meal plan does not cover meal period %', NEW.order_no, v_menu_period;
        END IF;
    END IF;

    IF NEW.payment_mode = 'wallet' AND TG_OP = 'INSERT' THEN
        SELECT w.status::text INTO v_wallet_status FROM canteen.wallet w WHERE w.wallet_id = NEW.wallet_id;
        IF v_wallet_status <> 'active' THEN
            RAISE EXCEPTION 'canteen order %: wallet is %', NEW.order_no, v_wallet_status;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION canteen.tg_canteen_order_validate() IS 'BEFORE INSERT/UPDATE on canteen_order: outlet open and accepting the payment mode, pickup date = daily menu date, menu published, pre-order before cutoff, meal-plan redemption valid (active, covers the date, outlet and meal period) and wallet active.';

CREATE TRIGGER trg_canteen_order_validate
    BEFORE INSERT OR UPDATE OF canteen_outlet_id, daily_menu_id, channel, payment_mode, wallet_id, meal_subscription_id, pickup_date
    ON canteen.canteen_order
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_canteen_order_validate();

-- -----------------------------------------------------------------------------
-- canteen_order: allowed status transitions and milestone timestamps
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_canteen_order_status_flow() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status = OLD.status THEN
        RETURN NEW;
    END IF;
    IF NOT ((OLD.status = 'placed'    AND NEW.status IN ('preparing', 'ready', 'served', 'cancelled'))
         OR (OLD.status = 'preparing' AND NEW.status IN ('ready', 'served', 'cancelled'))
         OR (OLD.status = 'ready'     AND NEW.status IN ('served', 'cancelled'))) THEN
        RAISE EXCEPTION 'canteen order %: status change % -> % is not allowed', NEW.order_no, OLD.status, NEW.status;
    END IF;
    IF NEW.status = 'preparing' THEN
        NEW.preparing_at := coalesce(NEW.preparing_at, now());
    ELSIF NEW.status = 'ready' THEN
        NEW.ready_at := coalesce(NEW.ready_at, now());
    ELSIF NEW.status = 'served' THEN
        NEW.served_at := coalesce(NEW.served_at, now());
    ELSIF NEW.status = 'cancelled' THEN
        NEW.cancelled_at := coalesce(NEW.cancelled_at, now());
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION canteen.tg_canteen_order_status_flow() IS 'BEFORE UPDATE OF status on canteen_order: forward-only kitchen workflow (placed -> preparing -> ready -> served, cancel from any open state) and fills the milestone timestamp of the new status.';

CREATE TRIGGER trg_canteen_order_status_flow
    BEFORE UPDATE OF status ON canteen.canteen_order
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_canteen_order_status_flow();

-- -----------------------------------------------------------------------------
-- canteen_order: status history and sold_qty refresh on cancellation
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_canteen_order_status_log() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_user uuid := core.fn_current_user_id();
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO canteen.canteen_order_status_history (canteen_order_id, from_status, to_status, changed_at, changed_by_user_id, note)
        VALUES (NEW.canteen_order_id, NULL, 'placed', NEW.ordered_at, coalesce(NEW.placed_by_user_id, v_user),
                'Order placed via ' || NEW.channel::text);
        IF NEW.status <> 'placed' THEN       -- order keyed in after the fact (offline POS sync)
            INSERT INTO canteen.canteen_order_status_history (canteen_order_id, from_status, to_status, changed_at, changed_by_user_id)
            VALUES (NEW.canteen_order_id, 'placed', NEW.status,
                    coalesce(NEW.served_at, NEW.cancelled_at, NEW.ready_at, NEW.preparing_at, NEW.ordered_at), v_user);
        END IF;
        RETURN NULL;
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
        INSERT INTO canteen.canteen_order_status_history (canteen_order_id, from_status, to_status, changed_at, changed_by_user_id, note)
        VALUES (NEW.canteen_order_id, OLD.status, NEW.status,
                CASE NEW.status
                    WHEN 'preparing' THEN NEW.preparing_at
                    WHEN 'ready'     THEN NEW.ready_at
                    WHEN 'served'    THEN NEW.served_at
                    WHEN 'cancelled' THEN NEW.cancelled_at
                    ELSE now()
                END,
                coalesce(v_user, NEW.updated_by),
                CASE WHEN NEW.status = 'cancelled' THEN NEW.cancel_reason END);
        IF NEW.status = 'cancelled' AND NEW.daily_menu_id IS NOT NULL THEN
            PERFORM canteen.fn_refresh_sold_qty(NEW.daily_menu_id);
        END IF;
    END IF;
    RETURN NULL;
END;
$$;
COMMENT ON FUNCTION canteen.tg_canteen_order_status_log() IS 'AFTER INSERT/UPDATE OF status on canteen_order: appends canteen_order_status_history rows stamped with the milestone time, and releases sold portions when an order is cancelled.';

CREATE TRIGGER trg_canteen_order_status_log
    AFTER INSERT OR UPDATE OF status ON canteen.canteen_order
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_canteen_order_status_log();

-- -----------------------------------------------------------------------------
-- canteen_order (deferred): a wallet-paid order has a matching purchase row
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_canteen_order_wallet_settled() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_purchase  numeric(12,2);
    v_refund    numeric(12,2);
    v_total     numeric(12,2);
    v_status    text;
    v_mode      text;
BEGIN
    -- Re-read the row: several queued events may exist for one order.
    SELECT o.total_amount, o.status::text, o.payment_mode::text
      INTO v_total, v_status, v_mode
      FROM canteen.canteen_order o
     WHERE o.canteen_order_id = NEW.canteen_order_id;
    IF v_mode IS DISTINCT FROM 'wallet' THEN
        RETURN NULL;
    END IF;
    SELECT coalesce(sum(t.txn_amount) FILTER (WHERE t.txn_type = 'purchase'), 0),
           coalesce(sum(t.txn_amount) FILTER (WHERE t.txn_type = 'refund'), 0)
      INTO v_purchase, v_refund
      FROM canteen.wallet_transaction t
     WHERE t.canteen_order_id = NEW.canteen_order_id;
    IF v_status = 'cancelled' THEN
        IF v_purchase + v_refund <> 0 THEN
            RAISE EXCEPTION 'canteen order %: a cancelled wallet order must be fully refunded (charged %, refunded %)',
                NEW.order_no, -v_purchase, v_refund;
        END IF;
    ELSIF -v_purchase <> v_total THEN
        RAISE EXCEPTION 'canteen order %: wallet-paid total % has no matching purchase ledger row (charged %)',
            NEW.order_no, v_total, -v_purchase;
    END IF;
    RETURN NULL;
END;
$$;
COMMENT ON FUNCTION canteen.tg_canteen_order_wallet_settled() IS 'Deferred constraint trigger on canteen_order: at commit, a wallet-paid order has exactly one purchase ledger row equal to its total, or, if cancelled, purchases and refunds that net to zero.';

CREATE CONSTRAINT TRIGGER trg_canteen_order_wallet_settled
    AFTER INSERT OR UPDATE ON canteen.canteen_order
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_canteen_order_wallet_settled();

-- -----------------------------------------------------------------------------
-- canteen_order_line: editable order, same outlet, not sold out, allergen block
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_canteen_order_line_guard() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_status        text;
    v_person        uuid;
    v_outlet        uuid;
    v_campus        uuid;
    v_menu          uuid;
    v_item_outlet   uuid;
    v_item_active   boolean;
    v_item_name     text;
    v_names         text;
    v_max           canteen.allergy_severity;
BEGIN
    SELECT o.status::text, o.person_id, o.canteen_outlet_id, o.daily_menu_id, co.campus_id
      INTO v_status, v_person, v_outlet, v_menu, v_campus
      FROM canteen.canteen_order o
      JOIN canteen.canteen_outlet co ON co.canteen_outlet_id = o.canteen_outlet_id
     WHERE o.canteen_order_id = NEW.canteen_order_id;
    IF v_status NOT IN ('placed', 'preparing') THEN
        RAISE EXCEPTION 'canteen order line: order is % and can no longer be changed', v_status;
    END IF;

    SELECT mi.canteen_outlet_id, mi.is_active, mi.name
      INTO v_item_outlet, v_item_active, v_item_name
      FROM canteen.menu_item mi
     WHERE mi.menu_item_id = NEW.menu_item_id;
    IF v_item_outlet <> v_outlet THEN
        RAISE EXCEPTION 'canteen order line: % is not sold at this outlet', v_item_name;
    END IF;
    IF TG_OP = 'INSERT' AND NOT v_item_active THEN
        RAISE EXCEPTION 'canteen order line: % is withdrawn from sale', v_item_name;
    END IF;
    IF TG_OP = 'INSERT' AND v_menu IS NOT NULL
       AND EXISTS (SELECT 1 FROM canteen.daily_menu_item dmi
                   WHERE dmi.daily_menu_id = v_menu AND dmi.menu_item_id = NEW.menu_item_id AND dmi.is_sold_out) THEN
        RAISE EXCEPTION 'canteen order line: % is sold out', v_item_name;
    END IF;

    -- Allergen check: item allergens against the customer's active allergies.
    SELECT string_agg(a.name || ' (' || pa.severity::text || ')', ', ' ORDER BY a.sort_order), max(pa.severity)
      INTO v_names, v_max
      FROM canteen.menu_item_allergen mia
      JOIN canteen.person_allergen pa
        ON pa.allergen_code = mia.allergen_code AND pa.person_id = v_person AND pa.is_active
      JOIN canteen.allergen a ON a.allergen_code = mia.allergen_code
     WHERE mia.menu_item_id = NEW.menu_item_id;
    IF v_names IS NULL THEN
        NEW.allergen_warning := NULL;
        RETURN NEW;
    END IF;
    NEW.allergen_warning := v_item_name || ' contains ' || v_names;
    IF v_max = 'anaphylaxis' THEN
        RAISE EXCEPTION 'allergen conflict: % contains % for this customer; anaphylaxis risk, sale blocked (no override possible)',
            v_item_name, v_names;
    END IF;
    IF NEW.allergen_override_by_user_id IS NULL THEN
        RAISE EXCEPTION 'allergen conflict: % contains % for this customer; a canteen manager override with a reason is required',
            v_item_name, v_names;
    END IF;
    IF NOT EXISTS (SELECT 1
                   FROM iam.user_role ur
                   WHERE ur.app_user_id = NEW.allergen_override_by_user_id
                     AND ur.role_code = 'canteen_manager'
                     AND ur.revoked_at IS NULL
                     AND (ur.valid_to IS NULL OR ur.valid_to >= current_date)
                     AND (ur.campus_id IS NULL OR ur.campus_id = v_campus)) THEN
        RAISE EXCEPTION 'allergen conflict: override by user % rejected; only a canteen_manager of this campus may override',
            NEW.allergen_override_by_user_id;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION canteen.tg_canteen_order_line_guard() IS 'BEFORE INSERT/UPDATE on canteen_order_line: order still open, item of the same outlet, active and not sold out; blocks items that contain an active allergen of the customer. anaphylaxis = hard block; lower severities need an override by a canteen_manager of the outlet campus. The API maps the exception to 409.';

CREATE TRIGGER trg_canteen_order_line_guard
    BEFORE INSERT OR UPDATE OF menu_item_id, quantity, allergen_override_by_user_id ON canteen.canteen_order_line
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_canteen_order_line_guard();

-- -----------------------------------------------------------------------------
-- canteen_order_line: order total and daily sold_qty rollup
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_canteen_order_line_rollup() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_order_id  uuid;
    v_menu      uuid;
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_order_id := OLD.canteen_order_id;
    ELSE
        v_order_id := NEW.canteen_order_id;
    END IF;
    UPDATE canteen.canteen_order o
       SET total_amount = s.total
      FROM (SELECT coalesce(sum(l.line_amount), 0) AS total
            FROM canteen.canteen_order_line l
            WHERE l.canteen_order_id = v_order_id) s
     WHERE o.canteen_order_id = v_order_id
       AND o.total_amount IS DISTINCT FROM s.total;
    SELECT o.daily_menu_id INTO v_menu FROM canteen.canteen_order o WHERE o.canteen_order_id = v_order_id;
    IF v_menu IS NOT NULL THEN
        IF TG_OP <> 'INSERT' THEN
            PERFORM canteen.fn_refresh_sold_qty(v_menu, OLD.menu_item_id);
        END IF;
        IF TG_OP <> 'DELETE' THEN
            PERFORM canteen.fn_refresh_sold_qty(v_menu, NEW.menu_item_id);
        END IF;
    END IF;
    RETURN NULL;
END;
$$;
COMMENT ON FUNCTION canteen.tg_canteen_order_line_rollup() IS 'AFTER INSERT/UPDATE/DELETE on canteen_order_line: recomputes canteen_order.total_amount and the sold_qty of the affected daily_menu_item rows.';

CREATE TRIGGER trg_canteen_order_line_rollup
    AFTER INSERT OR UPDATE OR DELETE ON canteen.canteen_order_line
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_canteen_order_line_rollup();

-- -----------------------------------------------------------------------------
-- wallet_transaction: lock wallet, status, daily limit, top-up payment, balance
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_wallet_transaction_apply() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_person        uuid;
    v_balance       numeric(12,2);
    v_limit         numeric(12,2);
    v_status        text;
    v_tz            text;
    v_spent         numeric(12,2);
    v_purpose       text;
    v_pay_status    text;
    v_pay_amount    numeric(12,2);
    v_payer         uuid;
    v_beneficiary   uuid;
    v_order_status  text;
    v_charged       numeric(12,2);
    v_refunded      numeric(12,2);
BEGIN
    SELECT w.person_id, w.balance_amount, w.daily_limit_amount, w.status::text
      INTO v_person, v_balance, v_limit, v_status
      FROM canteen.wallet w
     WHERE w.wallet_id = NEW.wallet_id
       FOR UPDATE;                                   -- serialises concurrent movements

    IF v_status = 'closed' THEN
        RAISE EXCEPTION 'wallet %: the wallet is closed', NEW.wallet_id;
    END IF;
    IF v_status = 'frozen' AND NEW.txn_amount < 0 THEN
        RAISE EXCEPTION 'wallet %: the wallet is frozen; spending is blocked until it is unfrozen', NEW.wallet_id;
    END IF;

    IF NEW.txn_type = 'top_up' THEN
        SELECT p.purpose::text, p.status::text, p.amount, p.payer_person_id, s.person_id
          INTO v_purpose, v_pay_status, v_pay_amount, v_payer, v_beneficiary
          FROM finance.payment p
          LEFT JOIN sis.student s ON s.student_id = p.student_id
         WHERE p.payment_id = NEW.payment_id;
        IF v_purpose IS DISTINCT FROM 'wallet_top_up' THEN
            RAISE EXCEPTION 'wallet top-up: payment % has purpose %; only wallet_top_up payments can credit a wallet',
                NEW.payment_id, v_purpose;
        END IF;
        IF v_pay_status IS DISTINCT FROM 'completed' THEN
            RAISE EXCEPTION 'wallet top-up: payment % is %, not completed', NEW.payment_id, v_pay_status;
        END IF;
        IF v_pay_amount <> NEW.txn_amount THEN
            RAISE EXCEPTION 'wallet top-up: amount % differs from payment amount %', NEW.txn_amount, v_pay_amount;
        END IF;
        IF v_person IS DISTINCT FROM v_beneficiary AND v_person IS DISTINCT FROM v_payer THEN
            RAISE EXCEPTION 'wallet top-up: payment % was made for another person', NEW.payment_id;
        END IF;
    ELSIF NEW.txn_type IN ('purchase', 'refund') THEN
        SELECT o.status::text INTO v_order_status FROM canteen.canteen_order o WHERE o.canteen_order_id = NEW.canteen_order_id;
        SELECT coalesce(-sum(t.txn_amount) FILTER (WHERE t.txn_type = 'purchase'), 0),
               coalesce(sum(t.txn_amount) FILTER (WHERE t.txn_type = 'refund'), 0)
          INTO v_charged, v_refunded
          FROM canteen.wallet_transaction t
         WHERE t.canteen_order_id = NEW.canteen_order_id;
        IF NEW.txn_type = 'purchase' AND v_order_status = 'cancelled' THEN
            RAISE EXCEPTION 'wallet purchase: order is cancelled';
        END IF;
        IF NEW.txn_type = 'refund' AND v_refunded + NEW.txn_amount > v_charged THEN
            RAISE EXCEPTION 'wallet refund: % would exceed the amount charged for the order (charged %, refunded %)',
                NEW.txn_amount, v_charged, v_refunded;
        END IF;
    END IF;

    IF NEW.txn_type = 'purchase' AND v_limit IS NOT NULL THEN
        SELECT o.timezone INTO v_tz FROM core.organization o LIMIT 1;
        v_tz := coalesce(v_tz, 'UTC');
        SELECT coalesce(-sum(t.txn_amount), 0)
          INTO v_spent
          FROM canteen.wallet_transaction t
         WHERE t.wallet_id = NEW.wallet_id
           AND t.txn_type IN ('purchase', 'refund')
           AND (t.txn_at AT TIME ZONE v_tz)::date = (NEW.txn_at AT TIME ZONE v_tz)::date;
        IF v_spent - NEW.txn_amount > v_limit THEN
            RAISE EXCEPTION 'wallet %: daily spend limit % exceeded (already spent % today, this purchase %)',
                NEW.wallet_id, v_limit, v_spent, -NEW.txn_amount;
        END IF;
    END IF;

    IF v_balance + NEW.txn_amount < 0 THEN
        RAISE EXCEPTION 'wallet %: insufficient balance % for a debit of %', NEW.wallet_id, v_balance, -NEW.txn_amount;
    END IF;
    NEW.balance_after_amount := v_balance + NEW.txn_amount;
    UPDATE canteen.wallet w
       SET balance_amount = NEW.balance_after_amount,
           last_txn_at    = greatest(coalesce(w.last_txn_at, NEW.txn_at), NEW.txn_at)
     WHERE w.wallet_id = NEW.wallet_id;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION canteen.tg_wallet_transaction_apply() IS 'BEFORE INSERT on wallet_transaction: locks the wallet row, blocks closed wallets and debits on frozen wallets, validates top-up payments (purpose wallet_top_up, completed, same amount, for this person), caps refunds at the amount charged, enforces the daily spend limit, rejects overdrafts and writes the new balance to the wallet and balance_after_amount.';

CREATE TRIGGER trg_wallet_transaction_apply
    BEFORE INSERT ON canteen.wallet_transaction
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_wallet_transaction_apply();

-- -----------------------------------------------------------------------------
-- Append-only ledgers: no UPDATE, no DELETE
-- -----------------------------------------------------------------------------
CREATE FUNCTION canteen.tg_ledger_immutable() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION '%.% is append-only: % is not allowed; record a compensating row instead',
        TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP;
END;
$$;
COMMENT ON FUNCTION canteen.tg_ledger_immutable() IS 'BEFORE UPDATE/DELETE on append-only tables (wallet_transaction, canteen_order_status_history): always raises.';

CREATE TRIGGER trg_wallet_transaction_immutable
    BEFORE UPDATE OR DELETE ON canteen.wallet_transaction
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_ledger_immutable();

CREATE TRIGGER trg_canteen_order_status_history_immutable
    BEFORE UPDATE ON canteen.canteen_order_status_history
    FOR EACH ROW EXECUTE FUNCTION canteen.tg_ledger_immutable();

    -- =============================================================================
-- 35 · partner — partner organizations, agreements, placement drives, offers,
--                internships, sponsorships
-- Module doc: docs/modules/35-partner.md
-- Depends on: core (campus), people (person), iam (app_user), docs (file),
-- hr (staff), academic (academic_year, program, grade_level), sis (student,
-- student_enrollment), exam (course_result), finance (scholarship).
-- Every table it references lives in an earlier module, so no deferred FK is
-- needed.
-- An external organization (recruiter, sponsor, affiliating body, university,
-- NGO, industry partner) is a partner_organization; its people are
-- partner_contacts who log in with role partner_contact and see only their own
-- organization's drives and applicants. The placement officer runs drives;
-- students apply only when they meet the drive's eligibility (program, grade
-- level, CGPA from published exam.course_result rows). A student may hold at
-- most one accepted offer per academic year.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Module-private ENUMs (fixed workflow states, §6)
-- -----------------------------------------------------------------------------
CREATE TYPE partner.agreement_status AS ENUM ('draft', 'under_review', 'active', 'expired', 'terminated');
COMMENT ON TYPE partner.agreement_status IS 'Lifecycle of a partner agreement: draft -> under_review -> active -> expired, or terminated early.';
CREATE TYPE partner.drive_status AS ENUM ('draft', 'open', 'closed', 'in_progress', 'completed', 'cancelled');
COMMENT ON TYPE partner.drive_status IS 'Placement drive workflow: draft (posted, awaiting approval) -> open (registration) -> closed (registration over) -> in_progress (rounds running) -> completed; cancelled from any state before completed.';
CREATE TYPE partner.placement_application_status AS ENUM ('applied', 'shortlisted', 'in_process', 'selected', 'rejected', 'withdrawn');
COMMENT ON TYPE partner.placement_application_status IS 'Applicant pipeline: applied -> shortlisted -> in_process (interview rounds) -> selected; rejected or withdrawn end the application.';
CREATE TYPE partner.round_result AS ENUM ('pending', 'passed', 'failed', 'absent', 'on_hold');
COMMENT ON TYPE partner.round_result IS 'Outcome of one applicant in one interview round.';
CREATE TYPE partner.offer_status AS ENUM ('draft', 'extended', 'accepted', 'declined', 'revoked', 'expired');
COMMENT ON TYPE partner.offer_status IS 'Job or internship offer: draft -> extended -> accepted, declined or expired; revoked by the employer.';
CREATE TYPE partner.internship_status AS ENUM ('planned', 'ongoing', 'completed', 'terminated', 'cancelled');
COMMENT ON TYPE partner.internship_status IS 'Internship lifecycle: planned -> ongoing -> completed; terminated early or cancelled before it starts.';

-- -----------------------------------------------------------------------------
-- partner_type — L: recruiter, sponsor, affiliating body …
-- -----------------------------------------------------------------------------
CREATE TABLE partner.partner_type (
    partner_type_code  core.code PRIMARY KEY,
    name               text NOT NULL,
    description        text,
    sort_order         smallint NOT NULL DEFAULT 0,
    is_active          boolean NOT NULL DEFAULT true,
    created_at         timestamptz NOT NULL DEFAULT now(),
    created_by         uuid,
    updated_at         timestamptz NOT NULL DEFAULT now(),
    updated_by         uuid
);
COMMENT ON TABLE  partner.partner_type IS 'Lookup: kinds of external partner (recruiter, sponsor, affiliating_body, university, ngo, industry_partner).';

-- -----------------------------------------------------------------------------
-- partner_organization — an external organization the school works with
-- -----------------------------------------------------------------------------
CREATE TABLE partner.partner_organization (
    partner_organization_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_type_code              core.code NOT NULL REFERENCES partner.partner_type (partner_type_code) ON UPDATE CASCADE,
    code                           varchar(20) NOT NULL,
    name                           text NOT NULL,
    legal_name                     text,
    industry                       text,
    website_url                    text,
    email                          core.email,
    phone                          core.phone,
    address_line1                  text,
    address_line2                  text,
    city                           text,
    state_region                   text,
    postal_code                    varchar(20),
    country_code                   char(2),
    tax_registration_no            varchar(40),
    relationship_manager_staff_id  uuid REFERENCES hr.staff (staff_id),
    logo_file_id                   uuid REFERENCES docs.file (file_id),
    partner_since_on               date,
    is_active                      boolean NOT NULL DEFAULT true,
    notes                          text,
    created_at                     timestamptz NOT NULL DEFAULT now(),
    created_by                     uuid,
    updated_at                     timestamptz NOT NULL DEFAULT now(),
    updated_by                     uuid,
    deleted_at                     timestamptz,
    CONSTRAINT uq_partner_organization_code UNIQUE (code),
    CONSTRAINT ck_partner_organization_country CHECK (country_code ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_partner_organization_website CHECK (website_url ~* '^https?://')
);
COMMENT ON TABLE  partner.partner_organization IS 'An external organization the school works with: recruiter, sponsor, affiliating body, university, NGO or industry partner. Soft-deleted via deleted_at.';
COMMENT ON COLUMN partner.partner_organization.code IS 'Short unique code shown in lists and used in drive codes (e.g. TECHNOVA).';
COMMENT ON COLUMN partner.partner_organization.legal_name IS 'Registered legal name used on agreements, when it differs from the trading name.';
COMMENT ON COLUMN partner.partner_organization.relationship_manager_staff_id IS 'School staff member who owns the relationship (usually the placement officer).';
COMMENT ON COLUMN partner.partner_organization.logo_file_id IS 'Logo shown in the partner directory and on drive postings.';
COMMENT ON COLUMN partner.partner_organization.partner_since_on IS 'Date the relationship began (first agreement or first drive).';
CREATE UNIQUE INDEX uix_partner_organization_name ON partner.partner_organization (lower(name)) WHERE deleted_at IS NULL;
CREATE INDEX ix_partner_organization_partner_type_code ON partner.partner_organization (partner_type_code);
CREATE INDEX ix_partner_organization_relationship_manager_staff_id ON partner.partner_organization (relationship_manager_staff_id) WHERE relationship_manager_staff_id IS NOT NULL;
CREATE INDEX ix_partner_organization_logo_file_id ON partner.partner_organization (logo_file_id) WHERE logo_file_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- partner_contact — a person who represents a partner organization
-- -----------------------------------------------------------------------------
CREATE TABLE partner.partner_contact (
    partner_contact_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_organization_id  uuid NOT NULL REFERENCES partner.partner_organization (partner_organization_id),
    person_id                uuid NOT NULL REFERENCES people.person (person_id),
    job_title                text,
    department               text,
    is_primary               boolean NOT NULL DEFAULT false,
    can_post_drives          boolean NOT NULL DEFAULT false,
    start_on                 date NOT NULL DEFAULT CURRENT_DATE,
    end_on                   date,
    is_active                boolean NOT NULL DEFAULT true,
    notes                    text,
    created_at               timestamptz NOT NULL DEFAULT now(),
    created_by               uuid,
    updated_at               timestamptz NOT NULL DEFAULT now(),
    updated_by               uuid,
    CONSTRAINT uq_partner_contact_organization_person UNIQUE (partner_organization_id, person_id),
    CONSTRAINT uq_partner_contact_id_organization UNIQUE (partner_contact_id, partner_organization_id),
    CONSTRAINT ck_partner_contact_dates CHECK (end_on >= start_on),
    CONSTRAINT ck_partner_contact_active CHECK (NOT is_active OR end_on IS NULL OR end_on >= start_on)
);
COMMENT ON TABLE  partner.partner_contact IS 'A person (people.person) who represents a partner organization. Contacts log in with role partner_contact and see only their own organization''s agreements, drives and applicants.';
COMMENT ON COLUMN partner.partner_contact.is_primary IS 'Main point of contact of the organization; at most one active primary contact per organization.';
COMMENT ON COLUMN partner.partner_contact.can_post_drives IS 'True when the contact may post placement drives from the partner portal (they start as draft and need placement-officer approval).';
COMMENT ON COLUMN partner.partner_contact.end_on IS 'Last day the person represents the organization; NULL = still current.';
CREATE UNIQUE INDEX uix_partner_contact_primary ON partner.partner_contact (partner_organization_id) WHERE is_primary AND is_active;
CREATE INDEX ix_partner_contact_person_id ON partner.partner_contact (person_id);

-- -----------------------------------------------------------------------------
-- partner_agreement — MoU, affiliation, sponsorship or recruitment agreement
-- -----------------------------------------------------------------------------
CREATE TABLE partner.partner_agreement (
    partner_agreement_id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_organization_id  uuid NOT NULL REFERENCES partner.partner_organization (partner_organization_id),
    campus_id                uuid REFERENCES core.campus (campus_id),
    agreement_type           varchar(20) NOT NULL,
    reference_no             varchar(40) NOT NULL,
    title                    text NOT NULL,
    status                   partner.agreement_status NOT NULL DEFAULT 'draft',
    valid_from               date NOT NULL,
    valid_to                 date,
    validity                 daterange GENERATED ALWAYS AS (daterange(valid_from, valid_to, '[]')) STORED,
    is_auto_renew            boolean NOT NULL DEFAULT false,
    renewal_notice_days      smallint,
    signed_on                date,
    signed_by_user_id        uuid REFERENCES iam.app_user (app_user_id),
    partner_signatory_name   text,
    agreement_file_id        uuid REFERENCES docs.file (file_id),
    terms_summary            text,
    terminated_on            date,
    termination_reason       text,
    created_at               timestamptz NOT NULL DEFAULT now(),
    created_by               uuid,
    updated_at               timestamptz NOT NULL DEFAULT now(),
    updated_by               uuid,
    CONSTRAINT uq_partner_agreement_reference_no UNIQUE (reference_no),
    CONSTRAINT uq_partner_agreement_id_organization UNIQUE (partner_agreement_id, partner_organization_id),
    CONSTRAINT ck_partner_agreement_type
        CHECK (agreement_type IN ('mou', 'affiliation', 'sponsorship', 'recruitment', 'internship', 'research', 'nda')),
    CONSTRAINT ck_partner_agreement_dates CHECK (valid_to >= valid_from),
    CONSTRAINT ck_partner_agreement_renewal CHECK (renewal_notice_days BETWEEN 0 AND 365),
    CONSTRAINT ck_partner_agreement_signed
        CHECK (status NOT IN ('active', 'expired') OR (signed_on IS NOT NULL AND signed_by_user_id IS NOT NULL)),
    CONSTRAINT ck_partner_agreement_terminated
        CHECK ((status = 'terminated') = (terminated_on IS NOT NULL AND termination_reason IS NOT NULL)),
    CONSTRAINT ex_partner_agreement_active_overlap
        EXCLUDE USING gist (partner_organization_id WITH =, agreement_type WITH =, validity WITH &&)
        WHERE (status = 'active')
);
COMMENT ON TABLE  partner.partner_agreement IS 'A signed (or draft) agreement with a partner: MoU, affiliation, sponsorship, recruitment, internship, research or NDA, with a validity range. One active agreement per organization and type at a time.';
COMMENT ON COLUMN partner.partner_agreement.campus_id IS 'Campus the agreement covers; NULL = the whole organization (all campuses).';
COMMENT ON COLUMN partner.partner_agreement.agreement_type IS 'mou, affiliation, sponsorship, recruitment, internship, research or nda.';
COMMENT ON COLUMN partner.partner_agreement.reference_no IS 'School-side agreement reference printed on the document (e.g. AGR-2026-014).';
COMMENT ON COLUMN partner.partner_agreement.valid_to IS 'Last day the agreement is in force; NULL = open-ended until terminated.';
COMMENT ON COLUMN partner.partner_agreement.renewal_notice_days IS 'Days before valid_to by which renewal or non-renewal must be notified; drives the expiry reminder.';
COMMENT ON COLUMN partner.partner_agreement.signed_by_user_id IS 'School signatory (principal or org admin); required once the agreement is active.';
COMMENT ON COLUMN partner.partner_agreement.partner_signatory_name IS 'Name and title of the person who signed for the partner.';
COMMENT ON COLUMN partner.partner_agreement.agreement_file_id IS 'Scanned signed copy (docs.file).';
CREATE INDEX ix_partner_agreement_partner_organization_id ON partner.partner_agreement (partner_organization_id);
CREATE INDEX ix_partner_agreement_campus_id ON partner.partner_agreement (campus_id) WHERE campus_id IS NOT NULL;
CREATE INDEX ix_partner_agreement_signed_by_user_id ON partner.partner_agreement (signed_by_user_id) WHERE signed_by_user_id IS NOT NULL;
CREATE INDEX ix_partner_agreement_agreement_file_id ON partner.partner_agreement (agreement_file_id) WHERE agreement_file_id IS NOT NULL;
CREATE INDEX ix_partner_agreement_valid_to ON partner.partner_agreement (valid_to) WHERE status = 'active';

-- -----------------------------------------------------------------------------
-- placement_drive — a recruitment or internship drive run with a partner
-- -----------------------------------------------------------------------------
CREATE TABLE partner.placement_drive (
    placement_drive_id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_organization_id       uuid NOT NULL REFERENCES partner.partner_organization (partner_organization_id),
    campus_id                     uuid NOT NULL REFERENCES core.campus (campus_id),
    academic_year_id              uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    coordinator_staff_id          uuid NOT NULL REFERENCES hr.staff (staff_id),
    posted_by_partner_contact_id  uuid,
    code                          varchar(30) NOT NULL,
    title                         text NOT NULL,
    drive_kind                    varchar(12) NOT NULL,
    role_title                    text NOT NULL,
    job_description               text,
    work_location                 text,
    work_mode                     varchar(10) NOT NULL DEFAULT 'onsite',
    positions_count               smallint NOT NULL DEFAULT 1,
    ctc_min_amount                core.amount,
    ctc_max_amount                core.amount,
    stipend_amount                core.amount,
    engagement_start_on           date,
    engagement_end_on             date,
    registration_opens_on         date NOT NULL,
    registration_closes_on        date NOT NULL,
    status                        partner.drive_status NOT NULL DEFAULT 'draft',
    approved_by_user_id           uuid REFERENCES iam.app_user (app_user_id),
    approved_at                   timestamptz,
    cancellation_reason           text,
    notes                         text,
    created_at                    timestamptz NOT NULL DEFAULT now(),
    created_by                    uuid,
    updated_at                    timestamptz NOT NULL DEFAULT now(),
    updated_by                    uuid,
    CONSTRAINT uq_placement_drive_code UNIQUE (code),
    CONSTRAINT uq_placement_drive_id_academic_year UNIQUE (placement_drive_id, academic_year_id),
    CONSTRAINT fk_placement_drive_posted_by_partner_contact FOREIGN KEY (posted_by_partner_contact_id, partner_organization_id)
        REFERENCES partner.partner_contact (partner_contact_id, partner_organization_id),
    CONSTRAINT ck_placement_drive_kind CHECK (drive_kind IN ('placement', 'internship')),
    CONSTRAINT ck_placement_drive_work_mode CHECK (work_mode IN ('onsite', 'hybrid', 'remote')),
    CONSTRAINT ck_placement_drive_positions CHECK (positions_count BETWEEN 1 AND 500),
    CONSTRAINT ck_placement_drive_registration CHECK (registration_closes_on >= registration_opens_on),
    CONSTRAINT ck_placement_drive_engagement CHECK (engagement_end_on >= engagement_start_on),
    CONSTRAINT ck_placement_drive_ctc CHECK (ctc_max_amount >= ctc_min_amount),
    CONSTRAINT ck_placement_drive_pay
        CHECK ((drive_kind = 'placement' AND ctc_min_amount IS NOT NULL)
            OR (drive_kind = 'internship' AND stipend_amount IS NOT NULL)),
    CONSTRAINT ck_placement_drive_approved
        CHECK (status IN ('draft', 'cancelled') OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL)),
    CONSTRAINT ck_placement_drive_cancelled CHECK ((status = 'cancelled') = (cancellation_reason IS NOT NULL))
);
COMMENT ON TABLE  partner.placement_drive IS 'A recruitment (placement) or internship drive run with a partner organization on one campus in one academic year. Partner contacts may post drives as draft; the placement officer approves and opens them.';
COMMENT ON COLUMN partner.placement_drive.coordinator_staff_id IS 'Placement officer who coordinates the drive on campus.';
COMMENT ON COLUMN partner.placement_drive.posted_by_partner_contact_id IS 'Partner contact who posted the drive from the partner portal; NULL = created by school staff. Must belong to the drive''s organization (composite FK).';
COMMENT ON COLUMN partner.placement_drive.code IS 'Unique drive code (e.g. TNS-INT-2027).';
COMMENT ON COLUMN partner.placement_drive.drive_kind IS 'placement (full-time job, CTC required) or internship (stipend required).';
COMMENT ON COLUMN partner.placement_drive.ctc_min_amount IS 'Lower bound of the annual cost-to-company offered, in the organization currency.';
COMMENT ON COLUMN partner.placement_drive.stipend_amount IS 'Monthly internship stipend.';
COMMENT ON COLUMN partner.placement_drive.engagement_start_on IS 'Expected joining date (placement) or internship start date.';
COMMENT ON COLUMN partner.placement_drive.registration_opens_on IS 'First day students may apply.';
COMMENT ON COLUMN partner.placement_drive.registration_closes_on IS 'Last day students may apply; enforced by the application eligibility trigger.';
COMMENT ON COLUMN partner.placement_drive.approved_by_user_id IS 'Placement officer who approved the drive; required for every status after draft except cancelled.';
CREATE INDEX ix_placement_drive_partner_organization_id ON partner.placement_drive (partner_organization_id);
CREATE INDEX ix_placement_drive_campus_id ON partner.placement_drive (campus_id);
CREATE INDEX ix_placement_drive_academic_year_id ON partner.placement_drive (academic_year_id);
CREATE INDEX ix_placement_drive_coordinator_staff_id ON partner.placement_drive (coordinator_staff_id);
CREATE INDEX ix_placement_drive_posted_by_partner_contact_id ON partner.placement_drive (posted_by_partner_contact_id) WHERE posted_by_partner_contact_id IS NOT NULL;
CREATE INDEX ix_placement_drive_approved_by_user_id ON partner.placement_drive (approved_by_user_id) WHERE approved_by_user_id IS NOT NULL;
CREATE INDEX ix_placement_drive_status ON partner.placement_drive (campus_id, status);

-- -----------------------------------------------------------------------------
-- placement_drive_eligibility — who may apply (program, grade level, CGPA)
-- -----------------------------------------------------------------------------
CREATE TABLE partner.placement_drive_eligibility (
    placement_drive_eligibility_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_drive_id              uuid NOT NULL REFERENCES partner.placement_drive (placement_drive_id) ON DELETE CASCADE,
    program_id                      uuid NOT NULL REFERENCES academic.program (program_id),
    grade_level_id                  uuid REFERENCES academic.grade_level (grade_level_id),
    min_cgpa                        numeric(3,2),
    notes                           text,
    created_at                      timestamptz NOT NULL DEFAULT now(),
    created_by                      uuid,
    updated_at                      timestamptz NOT NULL DEFAULT now(),
    updated_by                      uuid,
    CONSTRAINT uq_placement_drive_eligibility_rule UNIQUE NULLS NOT DISTINCT (placement_drive_id, program_id, grade_level_id),
    CONSTRAINT ck_placement_drive_eligibility_cgpa CHECK (min_cgpa BETWEEN 0 AND 4)
);
COMMENT ON TABLE  partner.placement_drive_eligibility IS 'Eligibility rules of a drive. A student may apply when ANY rule matches: currently enrolled in the program (and grade level, when set) with a CGPA of at least min_cgpa. A drive without rules is open to every enrolled student of its campus.';
COMMENT ON COLUMN partner.placement_drive_eligibility.grade_level_id IS 'Required grade level or semester of the program; NULL = any grade level of the program.';
COMMENT ON COLUMN partner.placement_drive_eligibility.min_cgpa IS 'Minimum cumulative GPA on the 4.00 scale, computed by partner.fn_student_cgpa from published course results; NULL = no CGPA requirement.';
CREATE INDEX ix_placement_drive_eligibility_program_id ON partner.placement_drive_eligibility (program_id);
CREATE INDEX ix_placement_drive_eligibility_grade_level_id ON partner.placement_drive_eligibility (grade_level_id) WHERE grade_level_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- placement_application — a student's application to a drive
-- -----------------------------------------------------------------------------
CREATE TABLE partner.placement_application (
    placement_application_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_drive_id        uuid NOT NULL,
    student_id                uuid NOT NULL REFERENCES sis.student (student_id),
    academic_year_id          uuid NOT NULL,
    status                    partner.placement_application_status NOT NULL DEFAULT 'applied',
    applied_at                timestamptz NOT NULL DEFAULT now(),
    cgpa_at_application       numeric(3,2),
    cover_note                text,
    shortlisted_at            timestamptz,
    decided_at                timestamptz,
    rejection_reason          text,
    withdrawn_at              timestamptz,
    withdrawal_reason         text,
    created_at                timestamptz NOT NULL DEFAULT now(),
    created_by                uuid,
    updated_at                timestamptz NOT NULL DEFAULT now(),
    updated_by                uuid,
    CONSTRAINT uq_placement_application_drive_student UNIQUE (placement_drive_id, student_id),
    CONSTRAINT uq_placement_application_id_drive UNIQUE (placement_application_id, placement_drive_id),
    CONSTRAINT uq_placement_application_id_student_year UNIQUE (placement_application_id, student_id, academic_year_id),
    CONSTRAINT fk_placement_application_placement_drive FOREIGN KEY (placement_drive_id, academic_year_id)
        REFERENCES partner.placement_drive (placement_drive_id, academic_year_id),
    CONSTRAINT ck_placement_application_cgpa CHECK (cgpa_at_application BETWEEN 0 AND 4),
    CONSTRAINT ck_placement_application_rejected CHECK ((status = 'rejected') = (rejection_reason IS NOT NULL)),
    CONSTRAINT ck_placement_application_withdrawn CHECK ((status = 'withdrawn') = (withdrawn_at IS NOT NULL)),
    CONSTRAINT ck_placement_application_decided CHECK (status NOT IN ('selected', 'rejected') OR decided_at IS NOT NULL)
);
COMMENT ON TABLE  partner.placement_application IS 'A student''s application to a placement drive (one per student and drive). The eligibility trigger blocks applications outside the registration window or from students who meet no eligibility rule (API 409).';
COMMENT ON COLUMN partner.placement_application.academic_year_id IS 'Copied from the drive by trigger; the composite FK keeps it equal to the drive''s year and lets job_offer enforce one accepted offer per student per year.';
COMMENT ON COLUMN partner.placement_application.cgpa_at_application IS 'CGPA snapshot taken by the eligibility trigger when the student applied.';
COMMENT ON COLUMN partner.placement_application.cover_note IS 'Short statement of interest written by the student.';
COMMENT ON COLUMN partner.placement_application.decided_at IS 'When the application was marked selected or rejected.';
CREATE INDEX ix_placement_application_student_id ON partner.placement_application (student_id);
CREATE INDEX ix_placement_application_status ON partner.placement_application (placement_drive_id, status);

-- -----------------------------------------------------------------------------
-- placement_interview_round — the ordered selection rounds of a drive
-- -----------------------------------------------------------------------------
CREATE TABLE partner.placement_interview_round (
    placement_interview_round_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_drive_id            uuid NOT NULL REFERENCES partner.placement_drive (placement_drive_id) ON DELETE CASCADE,
    round_no                      smallint NOT NULL,
    name                          text NOT NULL,
    round_type                    varchar(20) NOT NULL,
    mode                          varchar(10) NOT NULL DEFAULT 'onsite',
    scheduled_at                  timestamptz,
    duration_minutes              smallint,
    venue                         text,
    meeting_url                   text,
    is_elimination                boolean NOT NULL DEFAULT true,
    status                        varchar(12) NOT NULL DEFAULT 'scheduled',
    notes                         text,
    created_at                    timestamptz NOT NULL DEFAULT now(),
    created_by                    uuid,
    updated_at                    timestamptz NOT NULL DEFAULT now(),
    updated_by                    uuid,
    CONSTRAINT uq_placement_interview_round_drive_round_no UNIQUE (placement_drive_id, round_no),
    CONSTRAINT uq_placement_interview_round_id_drive UNIQUE (placement_interview_round_id, placement_drive_id),
    CONSTRAINT ck_placement_interview_round_no CHECK (round_no BETWEEN 1 AND 20),
    CONSTRAINT ck_placement_interview_round_type
        CHECK (round_type IN ('aptitude_test', 'coding_test', 'group_discussion', 'technical_interview', 'hr_interview', 'presentation')),
    CONSTRAINT ck_placement_interview_round_mode CHECK (mode IN ('onsite', 'online')),
    CONSTRAINT ck_placement_interview_round_status CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    CONSTRAINT ck_placement_interview_round_duration CHECK (duration_minutes BETWEEN 5 AND 600),
    CONSTRAINT ck_placement_interview_round_online CHECK (mode <> 'online' OR meeting_url IS NOT NULL)
);
COMMENT ON TABLE  partner.placement_interview_round IS 'An ordered selection round of a drive (aptitude test, coding test, group discussion, technical or HR interview, presentation).';
COMMENT ON COLUMN partner.placement_interview_round.round_no IS 'Order of the round within the drive, starting at 1.';
COMMENT ON COLUMN partner.placement_interview_round.is_elimination IS 'True when only applicants who pass this round may take later rounds.';
COMMENT ON COLUMN partner.placement_interview_round.meeting_url IS 'Video-call link; required for online rounds.';

-- -----------------------------------------------------------------------------
-- placement_round_result — an applicant's outcome in one round
-- -----------------------------------------------------------------------------
CREATE TABLE partner.placement_round_result (
    placement_round_result_id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_interview_round_id  uuid NOT NULL,
    placement_application_id      uuid NOT NULL,
    placement_drive_id            uuid NOT NULL,
    result                        partner.round_result NOT NULL DEFAULT 'pending',
    score                         numeric(5,2),
    interviewer_name              text,
    feedback                      text,
    evaluated_at                  timestamptz,
    recorded_by_user_id           uuid REFERENCES iam.app_user (app_user_id),
    created_at                    timestamptz NOT NULL DEFAULT now(),
    created_by                    uuid,
    updated_at                    timestamptz NOT NULL DEFAULT now(),
    updated_by                    uuid,
    CONSTRAINT uq_placement_round_result_round_application UNIQUE (placement_interview_round_id, placement_application_id),
    CONSTRAINT fk_placement_round_result_round FOREIGN KEY (placement_interview_round_id, placement_drive_id)
        REFERENCES partner.placement_interview_round (placement_interview_round_id, placement_drive_id) ON DELETE CASCADE,
    CONSTRAINT fk_placement_round_result_application FOREIGN KEY (placement_application_id, placement_drive_id)
        REFERENCES partner.placement_application (placement_application_id, placement_drive_id),
    CONSTRAINT ck_placement_round_result_score CHECK (score BETWEEN 0 AND 100),
    CONSTRAINT ck_placement_round_result_evaluated CHECK (result IN ('pending', 'on_hold') OR evaluated_at IS NOT NULL)
);
COMMENT ON TABLE  partner.placement_round_result IS 'Outcome of one applicant in one interview round. The composite FKs force the round and the application to belong to the same drive; a trigger blocks results after a failed elimination round.';
COMMENT ON COLUMN partner.placement_round_result.placement_drive_id IS 'Drive of both the round and the application (composite FKs).';
COMMENT ON COLUMN partner.placement_round_result.score IS 'Score out of 100 given by the partner''s panel, when the round is scored.';
COMMENT ON COLUMN partner.placement_round_result.interviewer_name IS 'Partner-side interviewer or panel name (partner staff are not app users unless they are contacts).';
COMMENT ON COLUMN partner.placement_round_result.recorded_by_user_id IS 'User who keyed the result: the placement officer or the partner contact.';
CREATE INDEX ix_placement_round_result_placement_application_id ON partner.placement_round_result (placement_application_id, placement_drive_id);
CREATE INDEX ix_placement_round_result_recorded_by_user_id ON partner.placement_round_result (recorded_by_user_id) WHERE recorded_by_user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- job_offer — the offer made to a selected applicant (1:1 with application)
-- -----------------------------------------------------------------------------
CREATE TABLE partner.job_offer (
    job_offer_id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_application_id  uuid NOT NULL,
    student_id                uuid NOT NULL,
    academic_year_id          uuid NOT NULL,
    offer_type                varchar(12) NOT NULL,
    role_title                text NOT NULL,
    ctc_amount                core.amount,
    stipend_amount            core.amount,
    joining_on                date,
    end_on                    date,
    work_location             text,
    offer_letter_file_id      uuid REFERENCES docs.file (file_id),
    status                    partner.offer_status NOT NULL DEFAULT 'draft',
    offered_at                timestamptz,
    respond_by_on             date,
    responded_at              timestamptz,
    decline_reason            text,
    revoked_reason            text,
    created_at                timestamptz NOT NULL DEFAULT now(),
    created_by                uuid,
    updated_at                timestamptz NOT NULL DEFAULT now(),
    updated_by                uuid,
    CONSTRAINT uq_job_offer_placement_application UNIQUE (placement_application_id),
    CONSTRAINT uq_job_offer_id_student UNIQUE (job_offer_id, student_id),
    CONSTRAINT fk_job_offer_placement_application FOREIGN KEY (placement_application_id, student_id, academic_year_id)
        REFERENCES partner.placement_application (placement_application_id, student_id, academic_year_id),
    CONSTRAINT ck_job_offer_type CHECK (offer_type IN ('full_time', 'internship')),
    CONSTRAINT ck_job_offer_pay
        CHECK ((offer_type = 'full_time' AND ctc_amount IS NOT NULL)
            OR (offer_type = 'internship' AND stipend_amount IS NOT NULL)),
    CONSTRAINT ck_job_offer_dates CHECK (end_on >= joining_on),
    CONSTRAINT ck_job_offer_internship_end CHECK (offer_type <> 'internship' OR end_on IS NOT NULL),
    CONSTRAINT ck_job_offer_extended CHECK (status = 'draft' OR (offered_at IS NOT NULL AND respond_by_on IS NOT NULL)),
    CONSTRAINT ck_job_offer_responded CHECK (status NOT IN ('accepted', 'declined') OR responded_at IS NOT NULL),
    CONSTRAINT ck_job_offer_declined CHECK (status <> 'declined' OR decline_reason IS NOT NULL),
    CONSTRAINT ck_job_offer_revoked CHECK ((status = 'revoked') = (revoked_reason IS NOT NULL))
);
COMMENT ON TABLE  partner.job_offer IS 'The full-time or internship offer made to a selected applicant (1:1 with the application). A student may hold at most one accepted offer per academic year (uix_job_offer_accepted_per_year, API 409).';
COMMENT ON COLUMN partner.job_offer.student_id IS 'Copied from the application by trigger; composite FK keeps it consistent.';
COMMENT ON COLUMN partner.job_offer.academic_year_id IS 'Academic year of the drive, copied from the application; scopes the one-accepted-offer rule.';
COMMENT ON COLUMN partner.job_offer.offer_type IS 'full_time (CTC required) or internship (monthly stipend and end date required); must match the drive kind.';
COMMENT ON COLUMN partner.job_offer.ctc_amount IS 'Annual cost-to-company of a full-time offer.';
COMMENT ON COLUMN partner.job_offer.stipend_amount IS 'Monthly stipend of an internship offer.';
COMMENT ON COLUMN partner.job_offer.offer_letter_file_id IS 'Signed offer letter (docs.file) uploaded by the partner.';
COMMENT ON COLUMN partner.job_offer.respond_by_on IS 'Last day the student may accept or decline; the offer expires after it.';
CREATE UNIQUE INDEX uix_job_offer_accepted_per_year ON partner.job_offer (student_id, academic_year_id) WHERE status = 'accepted';
CREATE INDEX ix_job_offer_student_id ON partner.job_offer (student_id);
CREATE INDEX ix_job_offer_offer_letter_file_id ON partner.job_offer (offer_letter_file_id) WHERE offer_letter_file_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- internship — a student's internship with a partner organization
-- -----------------------------------------------------------------------------
CREATE TABLE partner.internship (
    internship_id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id                     uuid NOT NULL REFERENCES sis.student (student_id),
    partner_organization_id        uuid NOT NULL REFERENCES partner.partner_organization (partner_organization_id),
    supervisor_partner_contact_id  uuid,
    faculty_mentor_staff_id        uuid NOT NULL REFERENCES hr.staff (staff_id),
    job_offer_id                   uuid,
    title                          text NOT NULL,
    start_on                       date NOT NULL,
    end_on                         date NOT NULL,
    period                         daterange GENERATED ALWAYS AS (daterange(start_on, end_on, '[]')) STORED,
    work_mode                      varchar(10) NOT NULL DEFAULT 'onsite',
    hours_per_week                 smallint,
    stipend_amount                 core.amount,
    is_for_credit                  boolean NOT NULL DEFAULT false,
    credits                        numeric(4,1),
    status                         partner.internship_status NOT NULL DEFAULT 'planned',
    evaluation_score               numeric(5,2),
    supervisor_feedback            text,
    mentor_feedback                text,
    terminated_on                  date,
    termination_reason             text,
    created_at                     timestamptz NOT NULL DEFAULT now(),
    created_by                     uuid,
    updated_at                     timestamptz NOT NULL DEFAULT now(),
    updated_by                     uuid,
    CONSTRAINT uq_internship_job_offer UNIQUE (job_offer_id),
    CONSTRAINT fk_internship_supervisor_partner_contact FOREIGN KEY (supervisor_partner_contact_id, partner_organization_id)
        REFERENCES partner.partner_contact (partner_contact_id, partner_organization_id),
    CONSTRAINT fk_internship_job_offer FOREIGN KEY (job_offer_id, student_id)
        REFERENCES partner.job_offer (job_offer_id, student_id),
    CONSTRAINT ck_internship_dates CHECK (end_on >= start_on),
    CONSTRAINT ck_internship_work_mode CHECK (work_mode IN ('onsite', 'hybrid', 'remote')),
    CONSTRAINT ck_internship_hours CHECK (hours_per_week BETWEEN 1 AND 60),
    CONSTRAINT ck_internship_credits CHECK ((is_for_credit AND credits > 0) OR (NOT is_for_credit AND credits IS NULL)),
    CONSTRAINT ck_internship_score CHECK (evaluation_score BETWEEN 0 AND 100),
    CONSTRAINT ck_internship_completed CHECK (status <> 'completed' OR evaluation_score IS NOT NULL),
    CONSTRAINT ck_internship_terminated CHECK ((status = 'terminated') = (terminated_on IS NOT NULL AND termination_reason IS NOT NULL)),
    CONSTRAINT ex_internship_student_overlap
        EXCLUDE USING gist (student_id WITH =, period WITH &&) WHERE (status NOT IN ('cancelled', 'terminated'))
);
COMMENT ON TABLE  partner.internship IS 'A student''s internship with a partner organization, supervised by a partner contact and mentored by a faculty member. Usually created from an accepted internship offer; a student cannot hold two overlapping internships.';
COMMENT ON COLUMN partner.internship.supervisor_partner_contact_id IS 'Partner-side supervisor; must be a contact of the same organization (composite FK).';
COMMENT ON COLUMN partner.internship.faculty_mentor_staff_id IS 'Faculty member who mentors the student and grades the internship for credit.';
COMMENT ON COLUMN partner.internship.job_offer_id IS 'Accepted internship offer this internship fulfils; NULL for internships arranged outside a drive. Composite FK keeps the student equal.';
COMMENT ON COLUMN partner.internship.stipend_amount IS 'Monthly stipend paid by the partner.';
COMMENT ON COLUMN partner.internship.credits IS 'Academic credits earned when the internship counts toward the program; required when is_for_credit.';
COMMENT ON COLUMN partner.internship.evaluation_score IS 'Final evaluation out of 100 combining supervisor and mentor assessments; required to complete.';
CREATE INDEX ix_internship_partner_organization_id ON partner.internship (partner_organization_id);
CREATE INDEX ix_internship_supervisor_partner_contact_id ON partner.internship (supervisor_partner_contact_id) WHERE supervisor_partner_contact_id IS NOT NULL;
CREATE INDEX ix_internship_faculty_mentor_staff_id ON partner.internship (faculty_mentor_staff_id);

-- -----------------------------------------------------------------------------
-- sponsorship — money or support pledged by a partner
-- -----------------------------------------------------------------------------
CREATE TABLE partner.sponsorship (
    sponsorship_id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_organization_id  uuid NOT NULL REFERENCES partner.partner_organization (partner_organization_id),
    academic_year_id         uuid NOT NULL REFERENCES academic.academic_year (academic_year_id),
    scholarship_id           uuid REFERENCES finance.scholarship (scholarship_id),
    partner_agreement_id     uuid,
    title                    text NOT NULL,
    sponsorship_kind         varchar(20) NOT NULL,
    committed_amount         core.amount NOT NULL,
    received_amount          core.amount NOT NULL DEFAULT 0,
    beneficiary_count        smallint,
    status                   varchar(12) NOT NULL DEFAULT 'pledged',
    pledged_on               date NOT NULL,
    last_received_on         date,
    recognition_note         text,
    notes                    text,
    created_at               timestamptz NOT NULL DEFAULT now(),
    created_by               uuid,
    updated_at               timestamptz NOT NULL DEFAULT now(),
    updated_by               uuid,
    CONSTRAINT fk_sponsorship_partner_agreement FOREIGN KEY (partner_agreement_id, partner_organization_id)
        REFERENCES partner.partner_agreement (partner_agreement_id, partner_organization_id),
    CONSTRAINT ck_sponsorship_kind
        CHECK (sponsorship_kind IN ('scholarship', 'event', 'infrastructure', 'prize', 'research', 'equipment')),
    CONSTRAINT ck_sponsorship_status CHECK (status IN ('pledged', 'active', 'completed', 'cancelled')),
    CONSTRAINT ck_sponsorship_received CHECK (received_amount <= committed_amount),
    CONSTRAINT ck_sponsorship_scholarship CHECK (sponsorship_kind <> 'scholarship' OR scholarship_id IS NOT NULL),
    CONSTRAINT ck_sponsorship_beneficiaries CHECK (beneficiary_count > 0),
    CONSTRAINT ck_sponsorship_received_on CHECK (received_amount = 0 OR last_received_on IS NOT NULL)
);
COMMENT ON TABLE  partner.sponsorship IS 'Money or support a partner pledges for an academic year: a scholarship fund (linked to finance.scholarship), an event, infrastructure, prizes, research or equipment. Funds themselves are received through finance.';
COMMENT ON COLUMN partner.sponsorship.scholarship_id IS 'Scholarship this sponsorship funds; required for scholarship sponsorships.';
COMMENT ON COLUMN partner.sponsorship.partner_agreement_id IS 'Agreement that governs the sponsorship; must belong to the same organization (composite FK).';
COMMENT ON COLUMN partner.sponsorship.committed_amount IS 'Total amount pledged for the academic year.';
COMMENT ON COLUMN partner.sponsorship.received_amount IS 'Amount received so far; never more than committed.';
COMMENT ON COLUMN partner.sponsorship.beneficiary_count IS 'Number of students or events the sponsorship is meant to support.';
COMMENT ON COLUMN partner.sponsorship.recognition_note IS 'How the sponsor is acknowledged (naming, logo on certificates, annual-day mention).';
CREATE INDEX ix_sponsorship_partner_organization_id ON partner.sponsorship (partner_organization_id);
CREATE INDEX ix_sponsorship_academic_year_id ON partner.sponsorship (academic_year_id);
CREATE INDEX ix_sponsorship_scholarship_id ON partner.sponsorship (scholarship_id) WHERE scholarship_id IS NOT NULL;
CREATE INDEX ix_sponsorship_partner_agreement_id ON partner.sponsorship (partner_agreement_id) WHERE partner_agreement_id IS NOT NULL;

-- =============================================================================
-- Functions and triggers (business rules)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- CGPA of a student from published course results
-- -----------------------------------------------------------------------------
CREATE FUNCTION partner.fn_student_cgpa(p_student_id uuid) RETURNS numeric
    LANGUAGE sql STABLE
AS $$
    SELECT exam.fn_student_cgpa(p_student_id);
$$;
COMMENT ON FUNCTION partner.fn_student_cgpa(uuid) IS 'Cumulative GPA on the 4.00 scale, delegated to exam.fn_student_cgpa so placements and transcripts always agree: sum(quality_points) / sum(credits_attempted) over the student''s published exam.course_result rows (a failed course counts with 0 points); NULL when the student has no published credit-bearing result.';

-- -----------------------------------------------------------------------------
-- Eligibility rule must fit the drive's campus; grade level within program
-- -----------------------------------------------------------------------------
CREATE FUNCTION partner.tg_placement_drive_eligibility_validate() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_drive_campus    uuid;
    v_program_campus  uuid;
BEGIN
    SELECT d.campus_id INTO v_drive_campus
      FROM partner.placement_drive d WHERE d.placement_drive_id = NEW.placement_drive_id;
    SELECT p.campus_id INTO v_program_campus
      FROM academic.program p WHERE p.program_id = NEW.program_id;
    IF v_program_campus IS DISTINCT FROM v_drive_campus THEN
        RAISE EXCEPTION 'drive eligibility: program % is not offered on the drive''s campus', NEW.program_id;
    END IF;
    IF NEW.grade_level_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM academic.grade_level g
         WHERE g.grade_level_id = NEW.grade_level_id AND g.program_id = NEW.program_id) THEN
        RAISE EXCEPTION 'drive eligibility: grade level % does not belong to program %', NEW.grade_level_id, NEW.program_id;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION partner.tg_placement_drive_eligibility_validate() IS 'BEFORE INSERT/UPDATE on placement_drive_eligibility: the program must run on the drive''s campus and the grade level must belong to the program.';

CREATE TRIGGER trg_placement_drive_eligibility_validate
    BEFORE INSERT OR UPDATE ON partner.placement_drive_eligibility
    FOR EACH ROW EXECUTE FUNCTION partner.tg_placement_drive_eligibility_validate();

-- -----------------------------------------------------------------------------
-- Application eligibility: window, campus, program, grade level, CGPA
-- -----------------------------------------------------------------------------
CREATE FUNCTION partner.tg_placement_application_eligibility() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    d           partner.placement_drive%ROWTYPE;
    v_on        date;
    v_enr       record;
    v_cgpa      numeric;
    v_has_rule  boolean;
BEGIN
    SELECT * INTO d FROM partner.placement_drive WHERE placement_drive_id = NEW.placement_drive_id;
    NEW.academic_year_id := d.academic_year_id;
    SELECT (NEW.applied_at AT TIME ZONE coalesce(c.timezone, o.timezone))::date INTO v_on
      FROM core.campus c CROSS JOIN core.organization o
     WHERE c.campus_id = d.campus_id;

    IF d.status <> 'open' THEN
        RAISE EXCEPTION 'placement application: drive % is not open for registration (status %)', d.code, d.status;
    END IF;
    IF v_on NOT BETWEEN d.registration_opens_on AND d.registration_closes_on THEN
        RAISE EXCEPTION 'placement application: drive % accepts applications from % to % only', d.code, d.registration_opens_on, d.registration_closes_on;
    END IF;

    SELECT e.program_id, e.grade_level_id, e.campus_id INTO v_enr
      FROM sis.student_enrollment e
     WHERE e.student_id = NEW.student_id
       AND e.status = 'enrolled'
       AND e.enrolled_on <= v_on
       AND (e.exited_on IS NULL OR e.exited_on >= v_on)
     ORDER BY e.enrolled_on DESC
     LIMIT 1;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'placement application: student % has no current enrollment', NEW.student_id;
    END IF;
    IF v_enr.campus_id <> d.campus_id THEN
        RAISE EXCEPTION 'placement application: drive % is for another campus', d.code;
    END IF;

    v_cgpa := partner.fn_student_cgpa(NEW.student_id);
    NEW.cgpa_at_application := v_cgpa;

    SELECT EXISTS (SELECT 1 FROM partner.placement_drive_eligibility r WHERE r.placement_drive_id = d.placement_drive_id)
      INTO v_has_rule;
    IF v_has_rule AND NOT EXISTS (
        SELECT 1 FROM partner.placement_drive_eligibility r
         WHERE r.placement_drive_id = d.placement_drive_id
           AND r.program_id = v_enr.program_id
           AND (r.grade_level_id IS NULL OR r.grade_level_id = v_enr.grade_level_id)
           AND (r.min_cgpa IS NULL OR v_cgpa >= r.min_cgpa)) THEN
        RAISE EXCEPTION 'placement application: student % does not meet the eligibility of drive % (program, grade level or CGPA %)',
            NEW.student_id, d.code, coalesce(v_cgpa::text, 'n/a');
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION partner.tg_placement_application_eligibility() IS 'BEFORE INSERT (and UPDATE of drive or student) on placement_application: copies the academic year, requires an open drive and an application date (campus local time) inside the registration window, requires a current enrollment on the drive''s campus, snapshots the CGPA and checks that at least one eligibility rule matches. The API maps the exception to 409 Conflict.';

CREATE TRIGGER trg_placement_application_eligibility
    BEFORE INSERT OR UPDATE OF placement_drive_id, student_id ON partner.placement_application
    FOR EACH ROW EXECUTE FUNCTION partner.tg_placement_application_eligibility();

-- -----------------------------------------------------------------------------
-- Round results: active applications only; no rounds after a failed elimination
-- -----------------------------------------------------------------------------
CREATE FUNCTION partner.tg_placement_round_result_validate() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_status    partner.placement_application_status;
    v_round_no  smallint;
BEGIN
    SELECT a.status INTO v_status
      FROM partner.placement_application a WHERE a.placement_application_id = NEW.placement_application_id;
    IF v_status IN ('applied', 'rejected', 'withdrawn') AND TG_OP = 'INSERT' THEN
        RAISE EXCEPTION 'round result: application % is % and cannot take interview rounds', NEW.placement_application_id, v_status;
    END IF;

    SELECT r.round_no INTO v_round_no
      FROM partner.placement_interview_round r WHERE r.placement_interview_round_id = NEW.placement_interview_round_id;
    IF EXISTS (
        SELECT 1
          FROM partner.placement_round_result pr
          JOIN partner.placement_interview_round r ON r.placement_interview_round_id = pr.placement_interview_round_id
         WHERE pr.placement_application_id = NEW.placement_application_id
           AND r.round_no < v_round_no
           AND r.is_elimination
           AND pr.result IN ('failed', 'absent')) THEN
        RAISE EXCEPTION 'round result: application % was eliminated in an earlier round', NEW.placement_application_id;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION partner.tg_placement_round_result_validate() IS 'BEFORE INSERT/UPDATE on placement_round_result: only shortlisted, in-process or selected applications take rounds, and an applicant who failed or missed an earlier elimination round cannot be scored in a later one.';

CREATE TRIGGER trg_placement_round_result_validate
    BEFORE INSERT OR UPDATE ON partner.placement_round_result
    FOR EACH ROW EXECUTE FUNCTION partner.tg_placement_round_result_validate();

-- -----------------------------------------------------------------------------
-- Offers: only for selected applicants; type follows the drive kind
-- -----------------------------------------------------------------------------
CREATE FUNCTION partner.tg_job_offer_validate() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_app_status  partner.placement_application_status;
    v_kind        varchar(12);
BEGIN
    SELECT a.status, a.student_id, a.academic_year_id, d.drive_kind
      INTO v_app_status, NEW.student_id, NEW.academic_year_id, v_kind
      FROM partner.placement_application a
      JOIN partner.placement_drive d ON d.placement_drive_id = a.placement_drive_id
     WHERE a.placement_application_id = NEW.placement_application_id;
    IF TG_OP = 'INSERT' AND v_app_status <> 'selected' THEN
        RAISE EXCEPTION 'job offer: application % is % — only selected applicants receive offers', NEW.placement_application_id, v_app_status;
    END IF;
    IF (v_kind = 'internship') <> (NEW.offer_type = 'internship') THEN
        RAISE EXCEPTION 'job offer: offer type % does not match the % drive', NEW.offer_type, v_kind;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION partner.tg_job_offer_validate() IS 'BEFORE INSERT/UPDATE on job_offer: copies student and academic year from the application, allows new offers only for selected applications and requires the offer type to match the drive kind. A second accepted offer in the same year fails on uix_job_offer_accepted_per_year (API 409).';

CREATE TRIGGER trg_job_offer_validate
    BEFORE INSERT OR UPDATE OF placement_application_id, offer_type ON partner.job_offer
    FOR EACH ROW EXECUTE FUNCTION partner.tg_job_offer_validate();

-- -----------------------------------------------------------------------------
-- Internship from an offer: accepted internship offer of the same organization
-- -----------------------------------------------------------------------------
CREATE FUNCTION partner.tg_internship_validate() RETURNS trigger
    LANGUAGE plpgsql
AS $$
DECLARE
    v_offer_status  partner.offer_status;
    v_offer_type    varchar(12);
    v_org           uuid;
BEGIN
    IF NEW.job_offer_id IS NULL THEN
        RETURN NEW;
    END IF;
    SELECT o.status, o.offer_type, d.partner_organization_id
      INTO v_offer_status, v_offer_type, v_org
      FROM partner.job_offer o
      JOIN partner.placement_application a ON a.placement_application_id = o.placement_application_id
      JOIN partner.placement_drive d ON d.placement_drive_id = a.placement_drive_id
     WHERE o.job_offer_id = NEW.job_offer_id;
    IF v_offer_type <> 'internship' THEN
        RAISE EXCEPTION 'internship: offer % is a full-time offer', NEW.job_offer_id;
    END IF;
    IF v_offer_status <> 'accepted' AND NEW.status NOT IN ('cancelled', 'terminated') THEN
        RAISE EXCEPTION 'internship: offer % is % — only an accepted offer starts an internship', NEW.job_offer_id, v_offer_status;
    END IF;
    IF v_org <> NEW.partner_organization_id THEN
        RAISE EXCEPTION 'internship: offer % was made by another organization', NEW.job_offer_id;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION partner.tg_internship_validate() IS 'BEFORE INSERT/UPDATE on internship: when linked to an offer, the offer must be an accepted internship offer from the same partner organization (the composite FK already keeps the student equal).';

CREATE TRIGGER trg_internship_validate
    BEFORE INSERT OR UPDATE OF job_offer_id, partner_organization_id, status ON partner.internship
    FOR EACH ROW EXECUTE FUNCTION partner.tg_internship_validate();

-- -----------------------------------------------------------------------------
-- Sponsorship of a scholarship: same academic year as the scholarship
-- -----------------------------------------------------------------------------
CREATE FUNCTION partner.tg_sponsorship_validate() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.scholarship_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM finance.scholarship s
         WHERE s.scholarship_id = NEW.scholarship_id AND s.academic_year_id = NEW.academic_year_id) THEN
        RAISE EXCEPTION 'sponsorship: scholarship % belongs to another academic year', NEW.scholarship_id;
    END IF;
    RETURN NEW;
END;
$$;
COMMENT ON FUNCTION partner.tg_sponsorship_validate() IS 'BEFORE INSERT/UPDATE on sponsorship: a funded scholarship must belong to the sponsorship''s academic year.';

CREATE TRIGGER trg_sponsorship_validate
    BEFORE INSERT OR UPDATE OF scholarship_id, academic_year_id ON partner.sponsorship
    FOR EACH ROW EXECUTE FUNCTION partner.tg_sponsorship_validate();

-- =============================================================================
-- Views
-- =============================================================================

-- -----------------------------------------------------------------------------
-- v_placement_drive_summary — pipeline counts per drive (dashboards, KPIs)
-- -----------------------------------------------------------------------------
CREATE VIEW partner.v_placement_drive_summary AS
SELECT d.placement_drive_id,
       d.code,
       d.title,
       d.campus_id,
       d.academic_year_id,
       d.partner_organization_id,
       d.drive_kind,
       d.status,
       d.positions_count,
       count(a.placement_application_id)                                         AS applicant_count,
       count(a.placement_application_id) FILTER (WHERE a.status IN ('shortlisted', 'in_process')) AS in_process_count,
       count(a.placement_application_id) FILTER (WHERE a.status = 'selected')    AS selected_count,
       count(a.placement_application_id) FILTER (WHERE a.status = 'rejected')    AS rejected_count,
       count(o.job_offer_id)                                                     AS offer_count,
       count(o.job_offer_id) FILTER (WHERE o.status = 'accepted')                AS accepted_offer_count
  FROM partner.placement_drive d
  LEFT JOIN partner.placement_application a ON a.placement_drive_id = d.placement_drive_id
  LEFT JOIN partner.job_offer o ON o.placement_application_id = a.placement_application_id
 GROUP BY d.placement_drive_id;
COMMENT ON VIEW partner.v_placement_drive_summary IS 'One row per placement drive with applicant, selection and offer counts; feeds the placement desk KPIs and the partner portal.';
-- =============================================================================
-- 80 · Deferred foreign keys
-- Four columns in early modules point at tables created by later modules
-- (docs/01-conventions.md §8). They are created as plain uuid columns (already
-- indexed) in their own module and the constraints are added here, once every
-- target table exists. Demo values are set by the later module's demo seed.
-- =============================================================================

ALTER TABLE core.organization
    ADD CONSTRAINT fk_organization_logo_file
    FOREIGN KEY (logo_file_id) REFERENCES docs.file (file_id) ON DELETE SET NULL;

ALTER TABLE core.campus
    ADD CONSTRAINT fk_campus_principal_staff
    FOREIGN KEY (principal_staff_id) REFERENCES hr.staff (staff_id) ON DELETE SET NULL;

ALTER TABLE core.department
    ADD CONSTRAINT fk_department_head_staff
    FOREIGN KEY (head_staff_id) REFERENCES hr.staff (staff_id) ON DELETE SET NULL;

ALTER TABLE people.person
    ADD CONSTRAINT fk_person_photo_file
    FOREIGN KEY (photo_file_id) REFERENCES docs.file (file_id) ON DELETE SET NULL;
-- =============================================================================
-- 95 · Generic triggers
-- 1. Standard columns (docs/01-conventions.md §4) on every table of every module:
--      trg_<table>_set_created  BEFORE INSERT → core.tg_set_created_audit()
--      trg_<table>_set_updated  BEFORE UPDATE → core.tg_set_updated_at()
--    Attached by catalogue inspection, so new tables are covered automatically
--    when this file is re-run (it drops and recreates its own triggers only).
-- 2. Row-change auditing (audit.tg_row_change) on the tables listed below —
--    people, access, money, marks, health, discipline, canteen wallet and
--    placement data. canteen.wallet_transaction is itself an append-only ledger.
-- Module-specific business triggers live in the module files.
-- =============================================================================

DO $$
DECLARE
    v_schemas constant text[] := ARRAY[
        'core', 'people', 'iam', 'docs', 'hr', 'academic', 'admission', 'sis',
        'timetable', 'attendance', 'exam', 'lms', 'finance', 'library', 'transport',
        'hostel', 'inventory', 'health', 'discipline', 'comms', 'events', 'alumni',
        'visitor', 'canteen', 'partner'];             -- audit.* is append-only: excluded
    r record;
BEGIN
    FOR r IN
        SELECT c.table_schema AS sch, c.table_name AS tbl,
               bool_or(c.column_name = 'created_by')                      AS has_created_by,
               count(*) FILTER (WHERE c.column_name IN
                     ('created_at', 'created_by', 'updated_at', 'updated_by')) = 4 AS has_all_four
        FROM information_schema.columns c
        JOIN information_schema.tables t
          ON t.table_schema = c.table_schema AND t.table_name = c.table_name
        WHERE t.table_type = 'BASE TABLE'
          AND c.table_schema = ANY (v_schemas)
        GROUP BY c.table_schema, c.table_name
        ORDER BY 1, 2
    LOOP
        IF r.has_created_by THEN
            EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I.%I', 'trg_' || r.tbl || '_set_created', r.sch, r.tbl);
            EXECUTE format('CREATE TRIGGER %I BEFORE INSERT ON %I.%I FOR EACH ROW EXECUTE FUNCTION core.tg_set_created_audit()',
                           'trg_' || r.tbl || '_set_created', r.sch, r.tbl);
        END IF;
        IF r.has_all_four THEN
            EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I.%I', 'trg_' || r.tbl || '_set_updated', r.sch, r.tbl);
            EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I.%I FOR EACH ROW EXECUTE FUNCTION core.tg_set_updated_at()',
                           'trg_' || r.tbl || '_set_updated', r.sch, r.tbl);
        END IF;
    END LOOP;
END;
$$;

-- -----------------------------------------------------------------------------
-- Row-change auditing. Extend the list to audit more tables; missing tables are
-- reported and skipped so the list can be kept ahead of the schema.
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    v_tables constant text[] := ARRAY[
        'core.organization', 'core.campus', 'core.setting',
        'people.person', 'people.guardian',
        'iam.app_user', 'iam.user_role', 'iam.role_permission',
        'docs.person_document', 'docs.issued_certificate',
        'hr.staff', 'hr.leave_request', 'hr.staff_salary_assignment', 'hr.payroll_run', 'hr.payslip',
        'admission.application',
        'sis.student', 'sis.student_guardian', 'sis.student_enrollment',
        'attendance.student_attendance',
        'exam.student_mark', 'exam.course_result', 'exam.report_card',
        'finance.student_concession', 'finance.invoice', 'finance.payment',
        'finance.payment_allocation', 'finance.refund', 'finance.expense',
        'health.medical_profile', 'health.clinic_visit',
        'discipline.incident', 'discipline.disciplinary_action',
        'visitor.gate_pass', 'visitor.watchlist',
        'canteen.person_allergen', 'canteen.wallet', 'canteen.meal_subscription',
        'canteen.canteen_order',
        'partner.partner_agreement', 'partner.placement_application', 'partner.job_offer',
        'partner.internship', 'partner.sponsorship'];
    v_tbl text;
    v_name text;
BEGIN
    FOREACH v_tbl IN ARRAY v_tables LOOP
        IF to_regclass(v_tbl) IS NULL THEN
            RAISE NOTICE 'audit trigger skipped, table % does not exist', v_tbl;
            CONTINUE;
        END IF;
        v_name := 'trg_' || split_part(v_tbl, '.', 2) || '_audit';
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', v_name, v_tbl);
        EXECUTE format('CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON %s FOR EACH ROW EXECUTE FUNCTION audit.tg_row_change()',
                       v_name, v_tbl);
    END LOOP;
END;
$$;
