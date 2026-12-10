-- Published verified-review totals on bookable services, for search results and rating sort.
-- Columns are appended so CREATE OR REPLACE keeps the existing column order.
CREATE OR REPLACE VIEW bookable_services AS SELECT s.*,p.display_name AS provider_name,p.specialty,p.languages,o.name AS partner_name,pp.city,pp.state,
 sc.formats AS allowed_modes,ss.intake_form_id AS specialty_intake_form_id,(SELECT expires_at FROM specialty_credentials cr WHERE cr.specialty_id=sc.id AND cr.provider_user_id=p.user_id) AS specialty_expiry,
 (SELECT count(*)::int FROM verified_reviews r WHERE r.service_id=s.id AND r.state='published') AS rating_count,
 (SELECT round(avg(r.rating),1)::float8 FROM verified_reviews r WHERE r.service_id=s.id AND r.state='published') AS rating_average
 FROM directory_services s JOIN provider_profiles p ON p.id=s.provider_id JOIN partner_profiles pp ON pp.organization_id=s.organization_id JOIN organizations o ON o.id=s.organization_id
 JOIN users u ON u.id=p.user_id LEFT JOIN specialty_services ss ON ss.service_id=s.id LEFT JOIN specialty_configs sc ON sc.id=ss.specialty_id
 WHERE s.active AND p.status='verified' AND p.verification_expires_at>now() AND p.licence_expires_on>CURRENT_DATE
 AND pp.status='verified' AND pp.verification_expires_at>now() AND u.status='active'
 AND EXISTS(SELECT 1 FROM user_roles ur WHERE ur.user_id=u.id AND ur.role='provider')
 AND EXISTS(SELECT 1 FROM organization_memberships m JOIN organization_membership_roles mr ON mr.organization_id=m.organization_id AND mr.user_id=m.user_id WHERE m.organization_id=s.organization_id AND m.user_id=p.user_id AND m.status='active' AND mr.role='provider')
 AND (ss.service_id IS NULL OR (sc.enabled AND sc.name=p.specialty AND sc.category=s.category AND EXISTS(SELECT 1 FROM specialty_credentials cr WHERE cr.specialty_id=sc.id AND cr.provider_user_id=p.user_id AND cr.enabled AND cr.expires_at>now())));
CREATE INDEX verified_reviews_service_published ON verified_reviews(service_id) WHERE state='published';
