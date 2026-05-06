/*
  # KRONOS Platform Schema - MAC3, MAC2, MAC1 Modules

  1. New Tables
    - `mac3_tickets` - Project Delivery Intelligence tickets (chiffrage/devis)
      - `id` (uuid, primary key)
      - `ref` (text, unique reference)
      - `type` (text - chiffrage/devis)
      - `title` (text)
      - `client` (text)
      - `perimeter` (text)
      - `assignee` (text)
      - `status` (text)
      - `sla_status` (text)
      - `sla_acknowledge_days` (integer)
      - `sla_delivery_days` (integer)
      - `days_overdue` (integer)
      - `created_at` (timestamptz)
      - `acknowledged_at` (timestamptz)
      - `delivered_at` (timestamptz)

    - `mac3_deliverables` - Project deliverables tracking
      - `id` (uuid, primary key)
      - `calitrack_id` (text)
      - `mac3_ref` (text, FK to mac3_tickets)
      - `type` (text)
      - `project` (text)
      - `perimeter` (text)
      - `team` (text)
      - `due_date` (date)
      - `delivered_date` (date)
      - `sharepoint_link` (text)
      - `status` (text)
      - `root_cause` (text)

    - `mac2_evolutions` - Evolution Follow-up Intelligence
      - `id` (uuid, primary key)
      - `ref` (text, unique reference)
      - `title` (text)
      - `project` (text)
      - `perimeter` (text)
      - `assignee` (text)
      - `status` (text)
      - `target_date` (date)
      - `deployment_link` (text)
      - `mandays_estimated` (numeric)
      - `mandays_consumed` (numeric)
      - `priority` (text)
      - `governance_status` (text)
      - `created_at` (timestamptz)

    - `mac1_incidents` - Production Request & Incident Intelligence
      - `id` (uuid, primary key)
      - `ref` (text, unique reference)
      - `title` (text)
      - `priority` (text - P1/P2/P3/P4)
      - `status` (text)
      - `sla_status` (text)
      - `assignee` (text)
      - `perimeter` (text)
      - `category` (text)
      - `escalation_level` (integer)
      - `root_cause` (text)
      - `resolution` (text)
      - `created_at` (timestamptz)
      - `acknowledged_at` (timestamptz)
      - `resolved_at` (timestamptz)

    - `agent_events` - Unified agent activity log
      - `id` (uuid, primary key)
      - `module` (text - MAC1/MAC2/MAC3)
      - `agent_type` (text)
      - `action` (text)
      - `target_ref` (text)
      - `result` (text)
      - `severity` (text)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to read data
    - Add policies for authenticated users to insert/update data
*/

-- MAC3 Tickets
CREATE TABLE IF NOT EXISTS mac3_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text UNIQUE NOT NULL,
  type text NOT NULL DEFAULT 'chiffrage' CHECK (type IN ('chiffrage', 'devis')),
  title text NOT NULL DEFAULT '',
  client text NOT NULL DEFAULT '',
  perimeter text NOT NULL DEFAULT '',
  assignee text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'acknowledged', 'in-progress', 'delivered', 'standby', 'validated')),
  sla_status text NOT NULL DEFAULT 'ontime' CHECK (sla_status IN ('ontime', 'atrisk', 'breached')),
  sla_acknowledge_days integer NOT NULL DEFAULT 5,
  sla_delivery_days integer NOT NULL DEFAULT 15,
  days_overdue integer DEFAULT 0,
  comments text DEFAULT '',
  linked_devis_id text,
  created_at timestamptz DEFAULT now(),
  acknowledged_at timestamptz,
  delivered_at timestamptz
);

ALTER TABLE mac3_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read mac3_tickets"
  ON mac3_tickets FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert mac3_tickets"
  ON mac3_tickets FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update mac3_tickets"
  ON mac3_tickets FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- MAC3 Deliverables
CREATE TABLE IF NOT EXISTS mac3_deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  calitrack_id text NOT NULL DEFAULT '',
  mac3_ref text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'cadrage' CHECK (type IN ('cadrage', 'specification', 'test', 'mep', 'suivi-post-mep')),
  project text NOT NULL DEFAULT '',
  perimeter text NOT NULL DEFAULT '',
  team text NOT NULL DEFAULT '',
  due_date date,
  delivered_date date,
  sharepoint_link text DEFAULT '',
  status text NOT NULL DEFAULT 'not-delivered' CHECK (status IN ('delivered', 'not-delivered', 'at-risk')),
  root_cause text DEFAULT '',
  exercise integer DEFAULT 2026,
  last_updated timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE mac3_deliverables ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read mac3_deliverables"
  ON mac3_deliverables FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert mac3_deliverables"
  ON mac3_deliverables FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update mac3_deliverables"
  ON mac3_deliverables FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- MAC2 Evolutions
CREATE TABLE IF NOT EXISTS mac2_evolutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text UNIQUE NOT NULL,
  title text NOT NULL DEFAULT '',
  project text NOT NULL DEFAULT '',
  perimeter text NOT NULL DEFAULT '',
  assignee text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in-progress', 'testing', 'ready-deploy', 'deployed', 'blocked', 'cancelled')),
  target_date date,
  deployment_link text DEFAULT '',
  mandays_estimated numeric DEFAULT 0,
  mandays_consumed numeric DEFAULT 0,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  governance_status text NOT NULL DEFAULT 'pending' CHECK (governance_status IN ('approved', 'pending', 'rejected', 'review')),
  dependency_ref text DEFAULT '',
  release_version text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE mac2_evolutions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read mac2_evolutions"
  ON mac2_evolutions FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert mac2_evolutions"
  ON mac2_evolutions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update mac2_evolutions"
  ON mac2_evolutions FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- MAC1 Incidents
CREATE TABLE IF NOT EXISTS mac1_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text UNIQUE NOT NULL,
  title text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'P3' CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'investigating', 'resolved', 'closed', 'escalated')),
  sla_status text NOT NULL DEFAULT 'ontime' CHECK (sla_status IN ('ontime', 'atrisk', 'breached')),
  assignee text NOT NULL DEFAULT '',
  perimeter text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'incident' CHECK (category IN ('incident', 'service-request', 'problem', 'change')),
  escalation_level integer DEFAULT 0,
  root_cause text DEFAULT '',
  resolution text DEFAULT '',
  subtask_created boolean DEFAULT false,
  problem_ticket_ref text DEFAULT '',
  desk_action_complete boolean DEFAULT false,
  provider text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  acknowledged_at timestamptz,
  resolved_at timestamptz
);

ALTER TABLE mac1_incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read mac1_incidents"
  ON mac1_incidents FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert mac1_incidents"
  ON mac1_incidents FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update mac1_incidents"
  ON mac1_incidents FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Agent Events (unified log)
CREATE TABLE IF NOT EXISTS agent_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module text NOT NULL DEFAULT 'MAC3' CHECK (module IN ('MAC1', 'MAC2', 'MAC3')),
  agent_type text NOT NULL DEFAULT 'orchestrator',
  action text NOT NULL DEFAULT '',
  target_ref text DEFAULT '',
  result text DEFAULT '',
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agent_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read agent_events"
  ON agent_events FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert agent_events"
  ON agent_events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_mac3_tickets_status ON mac3_tickets(status);
CREATE INDEX IF NOT EXISTS idx_mac3_tickets_sla_status ON mac3_tickets(sla_status);
CREATE INDEX IF NOT EXISTS idx_mac3_tickets_perimeter ON mac3_tickets(perimeter);
CREATE INDEX IF NOT EXISTS idx_mac3_deliverables_status ON mac3_deliverables(status);
CREATE INDEX IF NOT EXISTS idx_mac3_deliverables_mac3_ref ON mac3_deliverables(mac3_ref);
CREATE INDEX IF NOT EXISTS idx_mac2_evolutions_status ON mac2_evolutions(status);
CREATE INDEX IF NOT EXISTS idx_mac2_evolutions_priority ON mac2_evolutions(priority);
CREATE INDEX IF NOT EXISTS idx_mac1_incidents_priority ON mac1_incidents(priority);
CREATE INDEX IF NOT EXISTS idx_mac1_incidents_status ON mac1_incidents(status);
CREATE INDEX IF NOT EXISTS idx_mac1_incidents_sla_status ON mac1_incidents(sla_status);
CREATE INDEX IF NOT EXISTS idx_agent_events_module ON agent_events(module);
CREATE INDEX IF NOT EXISTS idx_agent_events_created_at ON agent_events(created_at);
