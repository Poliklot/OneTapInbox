"""Run against the installed wheel with Django available."""
from tempfile import TemporaryDirectory
import django
from django.conf import settings
from django.core.management import call_command
from django.template import Context, Template

with TemporaryDirectory() as root:
    settings.configure(
        INSTALLED_APPS=["django.contrib.staticfiles", "onetapinbox"],
        STATIC_URL="/assets/",
        STATIC_ROOT=root,
        STORAGES={"staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.ManifestStaticFilesStorage"}},
        TEMPLATES=[{"BACKEND": "django.template.backends.django.DjangoTemplates", "APP_DIRS": True}],
    )
    django.setup()
    call_command("collectstatic", interactive=False, verbosity=0)
    template = Template('{% load onetapinbox %}{% inbox_stylesheet %} {% inbox_button email "ru" %}')
    html = template.render(Context({"email": "private@gmail.com"}))
    assert "Открыть Gmail" in html and "private" not in html
    assert "/assets/onetapinbox/icons/gmail." in html
    assert "/assets/onetapinbox/widget." in html and html.count("<img ") == 1
    assert "<img" not in template.render(Context({"email": "<script>@example.org"}))
