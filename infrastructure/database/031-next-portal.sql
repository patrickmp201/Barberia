BEGIN;

CREATE ROLE saas_portal NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
CREATE TABLE portal_site (
    tenant_id uuid PRIMARY KEY REFERENCES tenant(id),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 60
        AND slug NOT IN ('acceso','panel','api','catalog','images','favicon','robots','sitemap')),
    primary_branch_id uuid NOT NULL,
    FOREIGN KEY (tenant_id,primary_branch_id) REFERENCES branch(tenant_id,id)
);
CREATE TABLE portal_location (
    tenant_id uuid NOT NULL REFERENCES portal_site(tenant_id),
    branch_id uuid NOT NULL,
    slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 60),
    published boolean NOT NULL DEFAULT false,
    show_products boolean NOT NULL DEFAULT false,
    hours_label text CHECK (length(hours_label) <= 240),
    picture text CHECK (picture IN ('studio-hero','studio-services')),
    palette text CHECK (palette IN ('noir','copper','ivory')),
    PRIMARY KEY (tenant_id,branch_id),
    UNIQUE (tenant_id,slug),
    FOREIGN KEY (tenant_id,branch_id) REFERENCES branch(tenant_id,id)
);
CREATE TABLE portal_worker (
    tenant_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    worker_id uuid NOT NULL,
    worker_kind text GENERATED ALWAYS AS ('worker'::text) STORED,
    PRIMARY KEY (tenant_id,branch_id,worker_id),
    FOREIGN KEY (tenant_id,branch_id) REFERENCES portal_location(tenant_id,branch_id),
    FOREIGN KEY (tenant_id,branch_id,worker_kind,worker_id)
        REFERENCES business_configuration(tenant_id,scope_id,kind,id)
);
ALTER TABLE portal_site ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_location ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_worker ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION read_portal(site_slug text, location_slug text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
    SELECT jsonb_build_object(
        'slug', site.slug, 'branchSlug', location.slug, 'business', business.name,
        'location', branch.name, 'hours', location.hours_label, 'picture', location.picture,
        'palette', location.palette, 'catalog',
            CASE WHEN location.show_products THEN content.catalog ELSE jsonb_set(content.catalog,'{items}',
                coalesce((SELECT jsonb_agg(item ORDER BY position)
                    FROM jsonb_array_elements(content.catalog->'items') WITH ORDINALITY AS listing(item,position)
                    WHERE item->>'kind'='service'),'[]'::jsonb)) END,
        'address', (SELECT data->>'address' FROM business_configuration
            WHERE tenant_id=site.tenant_id AND branch_id=location.branch_id AND kind='location' AND active),
        'description', (SELECT data->>'description' FROM business_configuration
            WHERE tenant_id=site.tenant_id AND branch_id IS NULL AND kind='business' AND active),
        'team', coalesce((SELECT jsonb_agg(jsonb_build_object('name',w.data->>'name','title',w.data->>'title')
            ORDER BY w.data->>'name') FROM portal_worker chosen
            JOIN business_configuration w ON (w.tenant_id,w.scope_id,w.kind,w.id) =
                (chosen.tenant_id,chosen.branch_id,chosen.worker_kind,chosen.worker_id)
            WHERE chosen.tenant_id=site.tenant_id AND chosen.branch_id=location.branch_id AND w.active), '[]'::jsonb),
        'locations', coalesce((SELECT jsonb_agg(jsonb_build_object('slug',l.slug,'name',b.name) ORDER BY l.slug)
            FROM portal_location l JOIN branch b ON (b.tenant_id,b.id)=(l.tenant_id,l.branch_id)
            WHERE l.tenant_id=site.tenant_id AND l.published AND public_catalog(l.tenant_id,l.branch_id) IS NOT NULL), '[]'::jsonb)
    )
    FROM portal_site site
    JOIN tenant business ON business.id=site.tenant_id AND business.active
    JOIN portal_location location ON location.tenant_id=site.tenant_id AND location.published
    JOIN branch ON (branch.tenant_id,branch.id)=(location.tenant_id,location.branch_id) AND branch.active
    CROSS JOIN LATERAL (SELECT public_catalog(site.tenant_id,location.branch_id) AS catalog) content
    WHERE site.slug=site_slug AND content.catalog IS NOT NULL AND
        (CASE WHEN location_slug IS NULL THEN location.branch_id=site.primary_branch_id ELSE location.slug=location_slug END)
$$;
REVOKE ALL ON FUNCTION read_portal(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION read_portal(text,text) TO saas_portal;
INSERT INTO security_schema(version) VALUES (31);
COMMIT;
