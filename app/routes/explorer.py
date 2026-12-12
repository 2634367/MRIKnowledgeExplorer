"""The explorer's read-only API: the screen list, the two documents rendered
to HTML, and the exam cards. Everything is read from content/ per request
(app/explorer/content.py), so an edited card or document shows on the next
load. Anyone signed in may read it, by browser or by API key, and each route is
a read-only MCP tool.

The explorer keeps nothing per person: its documents and cards are the
server's own files, the same for everyone. A copy or mirror of an account
(app/models/user_data.py) says so rather than leaving it unexplained.
"""
from __future__ import annotations

from typing import Annotated, Any, ClassVar

from msgspec import Meta
from starlette.requests import Request

from app.apidocs import PATH, Reply, route
from app.apidocs import Request as RequestType
from app.explorer import content
from app.models.user_data import register_user_data_not_copied
from app.routes.helpers import Refused

TAG = "Explorer"

register_user_data_not_copied(
    "explorer", "the explorer's documents and exam cards are the server's own content, the same for everyone"
)


class DocMeta(Reply):
    """A document screen."""

    api_name: ClassVar[str] = "ExplorerDocMeta"
    key: str
    name: str
    eyebrow: str
    blurb: str


class CardItem(Reply):
    """A card's entry in its sidebar group."""

    api_name: ClassVar[str] = "ExplorerCardItem"
    key: str
    name: str
    duration: str


class CardGroup(Reply):
    """A sidebar group of cards."""

    api_name: ClassVar[str] = "ExplorerCardGroup"
    label: str
    items: list[CardItem]


class CardMeta(Reply):
    """A card screen's heading."""

    api_name: ClassVar[str] = "ExplorerCardMeta"
    key: str
    name: str
    group: str
    duration: str
    blurb: str


class ManifestReply(Reply):
    docs: list[DocMeta]
    cardGroups: list[CardGroup]  # noqa: N815  (the front end's field name)
    cards: list[CardMeta]


class DocReply(Reply):
    key: str
    name: str
    file: str
    eyebrow: str
    blurb: str
    html: str


class Card(Reply):
    """One exam card: its heading and the parameter export itself."""

    api_name: ClassVar[str] = "ExplorerCard"
    key: str
    name: str
    file: str
    group: str
    duration: str
    blurb: str
    data: dict[str, Any]


class CardsReply(Reply):
    cards: dict[str, Card]


class VersionReply(Reply):
    version: str


class DocKey(RequestType):
    key: Annotated[str, PATH, Meta(max_length=40, description="A document key from GET /api/explorer/manifest: concepts or rationale.")]


class CardKey(RequestType):
    key: Annotated[str, PATH, Meta(max_length=40, description="A card key from GET /api/explorer/manifest, such as base or v3.")]


def _card(key: str) -> Card:
    try:
        return Card(**content.card(key))
    except FileNotFoundError as error:
        raise Refused.internal(f"card file missing: {error}") from None


@route(
    "GET /api/explorer/manifest", summary="Explorer contents",
    tag=TAG,
    description="The documents and exam cards the explorer shows, grouped as the sidebar groups them.",
    mcp="explorer_manifest", read_only=True,
)
def get_manifest(request: Request) -> ManifestReply:
    m = content.manifest()
    return ManifestReply(
        docs=[DocMeta(**d) for d in m["docs"]],
        cardGroups=[CardGroup(label=g["label"], items=[CardItem(**i) for i in g["items"]]) for g in m["cardGroups"]],
        cards=[CardMeta(**c) for c in m["cards"]],
    )


@route(
    "GET /api/explorer/docs/{key}", summary="Explorer document",
    tag=TAG, errors=(404,),
    description="One document rendered to HTML, with the calculators' places marked by data-widget.",
    mcp="explorer_doc", read_only=True,
)
def get_doc(request: Request, body: DocKey) -> DocReply:
    if body.key not in content.available_docs():
        raise Refused(404, "no such document")
    try:
        return DocReply(**content.doc(body.key))
    except (FileNotFoundError, LookupError) as error:
        raise Refused.internal(error) from None


@route(
    "GET /api/explorer/cards", summary="All exam cards",
    tag=TAG,
    description="Every exam card with its parameters, keyed by card key.",
    mcp="explorer_cards", read_only=True,
)
def get_cards(request: Request) -> CardsReply:
    return CardsReply(cards={key: _card(key) for key in content.CARD_INDEX})


@route(
    "GET /api/explorer/cards/{key}", summary="Exam card",
    tag=TAG, errors=(404,),
    description="One exam card with its parameters.",
    mcp="explorer_card", read_only=True,
)
def get_card(request: Request, body: CardKey) -> Card:
    if body.key not in content.CARD_INDEX:
        raise Refused(404, "no such card")
    return _card(body.key)


@route(
    "GET /api/explorer/version", summary="Explorer content version",
    tag=TAG,
    description="A fingerprint of every content file; it changes when a card or document is edited.",
    mcp="explorer_version", read_only=True,
)
def get_version(request: Request) -> VersionReply:
    return VersionReply(version=content.version())
