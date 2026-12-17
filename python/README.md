# OneTapInbox for Django

Add the button to the confirmation page after sending the email. Your login form
stays unchanged. Django picks the link locally. With same-origin static files,
the browser needs no third-party scripts or OneTapInbox API. The link opens
webmail directly without passing the email address or tracking clicks.

Install with `python -m pip install onetapinbox`. Add `"onetapinbox"` to
`INSTALLED_APPS` alongside `django.contrib.staticfiles` and deploy with
`python manage.py collectstatic`. Django is only required for template tags.

```django
{% load onetapinbox %}
<link rel="stylesheet" href="{% inbox_stylesheet %}">
{% inbox_button email %}
```

Uses the active language (English or Russian). Pass `"ru"` as the second
argument to override it. Unknown providers show a hint. No email address
is included in the HTML. Keep personalized pages private, cache static files only.

For plain Python, `from onetapinbox import button, stylesheet` gives you
`button(email, "en")` and a stylesheet URL. Serve the package's static
directory at the site root. No JavaScript or network lookups are required.
