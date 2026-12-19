import os
p = r'app/dashboard/settings/page.tsx'
with open(p, 'r', encoding='utf-8') as f:
    c = f.read()

# Fix the single quotes wrapping the template literals
c = c.replace("'${API_BASE_URL}/auth/me'", "`${API_BASE_URL}/auth/me`")
c = c.replace("'${API_BASE_URL}/admin/users'", "`${API_BASE_URL}/admin/users`")
c = c.replace("'${API_BASE_URL}/admin/logs?page_size=30'", "`${API_BASE_URL}/admin/logs?page_size=30`")
c = c.replace("'${API_BASE_URL}/admin/collector-status'", "`${API_BASE_URL}/admin/collector-status`")
c = c.replace("'${API_BASE_URL}/admin/collector-logs?lines=30'", "`${API_BASE_URL}/admin/collector-logs?lines=30`")
c = c.replace("'${API_BASE_URL}/auth/change-password'", "`${API_BASE_URL}/auth/change-password`")

with open(p, 'w', encoding='utf-8') as f:
    f.write(c)
