
-- Update profiles user_id to match new auth.users IDs by email
UPDATE profiles p
SET user_id = au.id
FROM auth.users au
WHERE au.email = p.email
  AND p.user_id != au.id;

-- Remove old user_roles that don't match any auth.users id
DELETE FROM user_roles
WHERE user_id NOT IN (SELECT id FROM auth.users);

-- For each auth user, ensure their roles exist based on profile email mapping
-- First get the mapping of old->new IDs via email
INSERT INTO user_roles (user_id, role)
SELECT DISTINCT au.id, ur.role
FROM user_roles ur
JOIN profiles p ON p.user_id = ur.user_id
JOIN auth.users au ON au.email = p.email
WHERE ur.user_id != au.id
ON CONFLICT (user_id, role) DO NOTHING;

-- Now delete roles with old user_ids that don't exist in auth.users
DELETE FROM user_roles
WHERE user_id NOT IN (SELECT id FROM auth.users);
