import re

from django import template
from django.templatetags.static import static
from django.utils.html import escape
from django.utils.safestring import mark_safe
from django.utils.translation import get_language

from onetapinbox import button, stylesheet

register = template.Library()


def _url(path):
    name, _, version = path.lstrip("/").partition("?")
    url = static(name)
    return url if "?" in url else url + "?" + version


@register.simple_tag
def inbox_stylesheet():
    return _url(stylesheet)


@register.simple_tag
def inbox_button(email, lang=None):
    html = button(email, lang or get_language())
    # Only the catalog supplies markup. Escape even a custom storage URL.
    return mark_safe(re.sub(r'src="([^"]+)"', lambda m: f'src="{escape(_url(m[1]))}"', html))
