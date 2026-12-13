# ColorID MCP server

[![ColorID MCP server](https://glama.ai/mcp/servers/zeisoft/colorid-mcp/badges/score.svg)](https://glama.ai/mcp/servers/zeisoft/colorid-mcp)

Paint color lookup, browsing and matching for AI assistants. Ask for a paint by name or code, page through a brand's colors by color family and lightness, or give a color (hex, RGB or Lab, or a whole palette) and get the closest paint in each brand, ranked by CIEDE2000 (ΔE). The library covers 39 paint brands (Sherwin-Williams, Benjamin Moore, Behr, Farrow & Ball, Dulux, Caparol and more) and RAL Classic.

The server is hosted. Connect your client to:

```
https://colorid.org/mcp
```

It speaks Streamable HTTP and needs no API key or sign-in. All five tools are read-only. This repository holds the documentation, the directory metadata and a small stdio bridge for clients that only start local servers. Every answer comes from colorid.org; the repository holds no color data.

REST endpoints and setup for every client: https://colorid.org/developers/

## Try it on Glama

The server is listed on Glama: https://glama.ai/mcp/servers/zeisoft/colorid-mcp (hosted connector: https://glama.ai/mcp/connectors/org.colorid/paint-colors). There you can browse the five tools and their quality score, and call them online in the [MCP Inspector](https://glama.ai/mcp/inspector) before you connect a client.

## Connect a client

### Claude Code

```
claude mcp add --transport http colorid https://colorid.org/mcp
```

Or in `.mcp.json` at the project root:

```json
{
  "mcpServers": {
    "colorid": { "type": "http", "url": "https://colorid.org/mcp" }
  }
}
```

### Claude Desktop and claude.ai

Customize > Connectors > + Add > Add custom connector. Name: `ColorID`, URL: `https://colorid.org/mcp`, Authentication: No sign in.

### Cursor

`~/.cursor/mcp.json`, or `.cursor/mcp.json` in a project:

```json
{
  "mcpServers": {
    "colorid": { "url": "https://colorid.org/mcp" }
  }
}
```

### VS Code

`.mcp.json` at the workspace root:

```json
{
  "mcpServers": {
    "colorid": { "type": "http", "url": "https://colorid.org/mcp" }
  }
}
```

### Clients that only run local (stdio) servers

```
git clone https://github.com/zeisoft/colorid-mcp
cd colorid-mcp
pnpm install && pnpm run build
```

Then point the client at `node /path/to/colorid-mcp/dist/index.js`. The bridge reads JSON-RPC messages from stdin, posts each one to `https://colorid.org/mcp` and writes the answer to stdout. Node 18 or later. The `Dockerfile` runs the same bridge.

## Tools

The schemas below are copied from the server's `tools/list` answer (protocol 2025-06-18, 2026-12-14). Every tool is read-only (`readOnlyHint`), idempotent, and has a title and an output schema.

### `find_paint_color`: Find a paint color

Look up paint colors by name or color code, such as "Hale Navy" or "SW 7029", across all 39 paint brands and RAL Classic, or in one brand. Use it when the user names a specific paint; for paints similar to a color value use match_color, and to list a brand's colors without naming one use browse_brand_colors. Matching is case-insensitive text matching, not fuzzy: an exact code match comes first, then colors whose name or code contains the query, in catalog order, so one name used by several brands returns one entry per brand (narrow it with brand). Returns at most limit colors (max 20, no paging) and an empty results array, not an error, when nothing matches. Read-only; about 60 requests per minute per IP, shared by all tools.

| Argument | Type | Required | Description |
|---|---|---|---|
| `query` | string | yes | Color name or code, 2 to 64 characters. A Sherwin-Williams code works with or without the SW prefix. (2 to 64 characters) |
| `brand` | string | no | Brand key from list_brands to search that brand only. Default: all brands and RAL. An unknown key is an error. |
| `limit` | integer | no | Maximum number of colors to return. (1 to 20, default 10) |

<details><summary>Input and output schema</summary>

```json
{
  "inputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "string",
        "minLength": 2,
        "maxLength": 64,
        "description": "Color name or code, 2 to 64 characters. A Sherwin-Williams code works with or without the SW prefix.",
        "examples": [
          "Hale Navy",
          "SW 7029",
          "Agreeable Gray"
        ]
      },
      "brand": {
        "type": "string",
        "description": "Brand key from list_brands to search that brand only. Default: all brands and RAL. An unknown key is an error.",
        "examples": [
          "benjamin-moore",
          "ral"
        ]
      },
      "limit": {
        "type": "integer",
        "minimum": 1,
        "maximum": 20,
        "default": 10,
        "description": "Maximum number of colors to return."
      }
    },
    "required": [
      "query"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "object",
        "properties": {
          "q": {
            "type": "string"
          },
          "brand": {
            "type": [
              "string",
              "null"
            ]
          },
          "limit": {
            "type": "integer"
          }
        },
        "required": [
          "q",
          "brand",
          "limit"
        ]
      },
      "results": {
        "type": "array",
        "description": "Exact code match first, then partial matches; empty when nothing matches.",
        "items": {
          "type": "object",
          "properties": {
            "brand": {
              "type": "object",
              "properties": {
                "key": {
                  "type": "string"
                },
                "name": {
                  "type": "string"
                }
              },
              "required": [
                "key",
                "name"
              ]
            },
            "code": {
              "type": "string",
              "description": "The maker's color code (for some brands the code is the name)."
            },
            "name": {
              "type": "string"
            },
            "hex": {
              "type": "string",
              "pattern": "^#[0-9A-F]{6}$"
            },
            "rgb": {
              "type": "object",
              "properties": {
                "r": {
                  "type": "integer"
                },
                "g": {
                  "type": "integer"
                },
                "b": {
                  "type": "integer"
                }
              },
              "required": [
                "r",
                "g",
                "b"
              ]
            },
            "lab": {
              "type": "object",
              "description": "CIELAB, D65.",
              "properties": {
                "l": {
                  "type": "number"
                },
                "a": {
                  "type": "number"
                },
                "b": {
                  "type": "number"
                }
              },
              "required": [
                "l",
                "a",
                "b"
              ]
            },
            "lrv": {
              "type": "object",
              "description": "Light reflectance value 0-100. source is 'official' when the maker publishes it, otherwise 'calculated' from the color.",
              "properties": {
                "value": {
                  "type": "number"
                },
                "source": {
                  "type": "string",
                  "enum": [
                    "official",
                    "calculated"
                  ]
                }
              },
              "required": [
                "value",
                "source"
              ]
            },
            "url": {
              "type": "string",
              "format": "uri",
              "description": "The color on colorid.org: a RAL code's page, or the paint color's row on its brand and color family page. Link to it when you show the color."
            }
          },
          "required": [
            "brand",
            "code",
            "name",
            "hex",
            "rgb",
            "lab",
            "lrv",
            "url"
          ]
        }
      },
      "attribution": {
        "type": "object",
        "description": "Required credit: link to colorid.org and to the color page.",
        "properties": {
          "required": {
            "type": "boolean"
          },
          "text": {
            "type": "string"
          },
          "url": {
            "type": "string",
            "format": "uri"
          },
          "html": {
            "type": "string"
          }
        },
        "required": [
          "required",
          "text",
          "url",
          "html"
        ]
      }
    },
    "required": [
      "query",
      "results",
      "attribution"
    ]
  },
  "annotations": {
    "title": "Find a paint color",
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  }
}
```

</details>

### `match_color`: Match a color to paint

Find the paint closest to one color value, given as exactly one of hex, rgb or lab, with at most one match per brand, ranked by CIEDE2000 (ΔE). Use it to find the paint nearest a known color or the same color in other brands (pass that color's hex); for several colors at once use match_palette, for a paint name or code use find_paint_color. Only paints within ΔE 6 are returned, each with a verdict (veryClose under 2, close under 4, similar up to 6), so the list can be shorter than limit, or empty when no brand has anything close. Searches all 39 paint brands unless brands is given; RAL Classic only when brands names "ral". Read-only; about 60 requests per minute per IP, shared by all tools.

| Argument | Type | Required | Description |
|---|---|---|---|
| `hex` | string | no | The color as RRGGBB or RGB, with or without #. Give exactly one of hex, rgb or lab. (pattern `^#?([0-9a-fA-F]{6}\|[0-9a-fA-F]{3})$`) |
| `rgb` | object | no | The color as sRGB, each channel a whole number 0-255. Give exactly one of hex, rgb or lab. |
| `lab` | object | no | The color as CIELAB, D65: l 0-100, a and b -128 to 128. Matched exactly, with no round trip through sRGB. Give exactly one of hex, rgb or lab. |
| `brands` | array of string | no | Brand keys from list_brands to search. Default: all 39 paint brands, without RAL; add "ral" for RAL Classic. (at most 40 items) |
| `limit` | integer | no | Maximum number of brands to return, closest first. (1 to 10, default 5) |

<details><summary>Input and output schema</summary>

```json
{
  "inputSchema": {
    "type": "object",
    "properties": {
      "hex": {
        "type": "string",
        "pattern": "^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$",
        "description": "The color as RRGGBB or RGB, with or without #. Give exactly one of hex, rgb or lab.",
        "examples": [
          "#7F9B8E",
          "D4CDC4"
        ]
      },
      "rgb": {
        "type": "object",
        "description": "The color as sRGB, each channel a whole number 0-255. Give exactly one of hex, rgb or lab.",
        "properties": {
          "r": {
            "type": "integer",
            "minimum": 0,
            "maximum": 255
          },
          "g": {
            "type": "integer",
            "minimum": 0,
            "maximum": 255
          },
          "b": {
            "type": "integer",
            "minimum": 0,
            "maximum": 255
          }
        },
        "required": [
          "r",
          "g",
          "b"
        ],
        "additionalProperties": false
      },
      "lab": {
        "type": "object",
        "description": "The color as CIELAB, D65: l 0-100, a and b -128 to 128. Matched exactly, with no round trip through sRGB. Give exactly one of hex, rgb or lab.",
        "properties": {
          "l": {
            "type": "number",
            "minimum": 0,
            "maximum": 100
          },
          "a": {
            "type": "number",
            "minimum": -128,
            "maximum": 128
          },
          "b": {
            "type": "number",
            "minimum": -128,
            "maximum": 128
          }
        },
        "required": [
          "l",
          "a",
          "b"
        ],
        "additionalProperties": false
      },
      "brands": {
        "type": "array",
        "items": {
          "type": "string"
        },
        "maxItems": 40,
        "description": "Brand keys from list_brands to search. Default: all 39 paint brands, without RAL; add \"ral\" for RAL Classic.",
        "examples": [
          [
            "sherwin-williams",
            "benjamin-moore"
          ]
        ]
      },
      "limit": {
        "type": "integer",
        "minimum": 1,
        "maximum": 10,
        "default": 5,
        "description": "Maximum number of brands to return, closest first."
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "object",
        "description": "The color as understood, in all three notations. lab is what was matched; for a lab input outside the sRGB gamut, hex and rgb are the nearest sRGB color.",
        "properties": {
          "hex": {
            "type": "string"
          },
          "rgb": {
            "type": "object",
            "properties": {
              "r": {
                "type": "integer"
              },
              "g": {
                "type": "integer"
              },
              "b": {
                "type": "integer"
              }
            },
            "required": [
              "r",
              "g",
              "b"
            ]
          },
          "lab": {
            "type": "object",
            "description": "CIELAB, D65.",
            "properties": {
              "l": {
                "type": "number"
              },
              "a": {
                "type": "number"
              },
              "b": {
                "type": "number"
              }
            },
            "required": [
              "l",
              "a",
              "b"
            ]
          },
          "brands": {
            "type": [
              "array",
              "null"
            ],
            "items": {
              "type": "string"
            }
          },
          "limit": {
            "type": "integer"
          }
        },
        "required": [
          "hex",
          "rgb",
          "lab",
          "brands",
          "limit"
        ]
      },
      "maxDeltaE": {
        "type": "number"
      },
      "matches": {
        "type": "array",
        "description": "Closest first, at most one per brand; empty when nothing is within maxDeltaE.",
        "items": {
          "type": "object",
          "properties": {
            "brand": {
              "type": "object",
              "properties": {
                "key": {
                  "type": "string"
                },
                "name": {
                  "type": "string"
                }
              },
              "required": [
                "key",
                "name"
              ]
            },
            "code": {
              "type": "string",
              "description": "The maker's color code (for some brands the code is the name)."
            },
            "name": {
              "type": "string"
            },
            "hex": {
              "type": "string",
              "pattern": "^#[0-9A-F]{6}$"
            },
            "rgb": {
              "type": "object",
              "properties": {
                "r": {
                  "type": "integer"
                },
                "g": {
                  "type": "integer"
                },
                "b": {
                  "type": "integer"
                }
              },
              "required": [
                "r",
                "g",
                "b"
              ]
            },
            "lab": {
              "type": "object",
              "description": "CIELAB, D65.",
              "properties": {
                "l": {
                  "type": "number"
                },
                "a": {
                  "type": "number"
                },
                "b": {
                  "type": "number"
                }
              },
              "required": [
                "l",
                "a",
                "b"
              ]
            },
            "lrv": {
              "type": "object",
              "description": "Light reflectance value 0-100. source is 'official' when the maker publishes it, otherwise 'calculated' from the color.",
              "properties": {
                "value": {
                  "type": "number"
                },
                "source": {
                  "type": "string",
                  "enum": [
                    "official",
                    "calculated"
                  ]
                }
              },
              "required": [
                "value",
                "source"
              ]
            },
            "url": {
              "type": "string",
              "format": "uri",
              "description": "The color on colorid.org: a RAL code's page, or the paint color's row on its brand and color family page. Link to it when you show the color."
            },
            "deltaE": {
              "type": "number",
              "description": "CIEDE2000 distance to the requested color; lower is closer."
            },
            "verdict": {
              "type": "object",
              "description": "veryClose under ΔE 2 (hard to tell apart on a wall), close under 4 (visible side by side), similar up to 6 (a substitute).",
              "properties": {
                "level": {
                  "type": "string",
                  "enum": [
                    "veryClose",
                    "close",
                    "similar"
                  ]
                },
                "label": {
                  "type": "string"
                }
              },
              "required": [
                "level",
                "label"
              ]
            }
          },
          "required": [
            "brand",
            "code",
            "name",
            "hex",
            "rgb",
            "lab",
            "lrv",
            "url",
            "deltaE",
            "verdict"
          ]
        }
      },
      "attribution": {
        "type": "object",
        "description": "Required credit: link to colorid.org and to the color page.",
        "properties": {
          "required": {
            "type": "boolean"
          },
          "text": {
            "type": "string"
          },
          "url": {
            "type": "string",
            "format": "uri"
          },
          "html": {
            "type": "string"
          }
        },
        "required": [
          "required",
          "text",
          "url",
          "html"
        ]
      }
    },
    "required": [
      "query",
      "maxDeltaE",
      "matches",
      "attribution"
    ]
  },
  "annotations": {
    "title": "Match a color to paint",
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  }
}
```

</details>

### `match_palette`: Match a palette to paint

Find the closest paints for up to 8 hex colors in one call; each color gets its own list with at most one match per brand, closest first. Use it for a palette, a scheme compared across brands, or converting several colors at once; for a single color use match_color, which also takes rgb and lab. The rules are match_color's: a ΔE 6 cutoff with veryClose, close and similar verdicts, 39 paint brands unless brands is given, RAL Classic only when brands names "ral". A color with nothing close gets an empty matches array while the others still return. Counts as one request against the limit. Read-only; about 60 requests per minute per IP, shared by all tools.

| Argument | Type | Required | Description |
|---|---|---|---|
| `colors` | array of string | yes | 1 to 8 colors as RRGGBB or RGB hex, with or without #. Results keep this order. (1 to 8 items) |
| `brands` | array of string | no | Brand keys from list_brands to search. Default: all 39 paint brands, without RAL; add "ral" for RAL Classic. (at most 40 items) |
| `limit` | integer | no | Maximum number of brands to return per color, closest first. (1 to 5, default 3) |

<details><summary>Input and output schema</summary>

```json
{
  "inputSchema": {
    "type": "object",
    "properties": {
      "colors": {
        "type": "array",
        "items": {
          "type": "string",
          "pattern": "^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$"
        },
        "minItems": 1,
        "maxItems": 8,
        "description": "1 to 8 colors as RRGGBB or RGB hex, with or without #. Results keep this order.",
        "examples": [
          [
            "#7F9B8E",
            "D4CDC4",
            "#1F2E4D"
          ]
        ]
      },
      "brands": {
        "type": "array",
        "items": {
          "type": "string"
        },
        "maxItems": 40,
        "description": "Brand keys from list_brands to search. Default: all 39 paint brands, without RAL; add \"ral\" for RAL Classic.",
        "examples": [
          [
            "sherwin-williams",
            "benjamin-moore"
          ]
        ]
      },
      "limit": {
        "type": "integer",
        "minimum": 1,
        "maximum": 5,
        "default": 3,
        "description": "Maximum number of brands to return per color, closest first."
      }
    },
    "required": [
      "colors"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "object",
        "properties": {
          "colors": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "brands": {
            "type": [
              "array",
              "null"
            ],
            "items": {
              "type": "string"
            }
          },
          "limit": {
            "type": "integer"
          }
        },
        "required": [
          "colors",
          "brands",
          "limit"
        ]
      },
      "maxDeltaE": {
        "type": "number"
      },
      "results": {
        "type": "array",
        "description": "One entry per input color, in input order.",
        "items": {
          "type": "object",
          "properties": {
            "hex": {
              "type": "string",
              "description": "The input color."
            },
            "matches": {
              "type": "array",
              "description": "Closest first; empty when nothing is within maxDeltaE.",
              "items": {
                "type": "object",
                "properties": {
                  "brand": {
                    "type": "object",
                    "properties": {
                      "key": {
                        "type": "string"
                      },
                      "name": {
                        "type": "string"
                      }
                    },
                    "required": [
                      "key",
                      "name"
                    ]
                  },
                  "code": {
                    "type": "string",
                    "description": "The maker's color code (for some brands the code is the name)."
                  },
                  "name": {
                    "type": "string"
                  },
                  "hex": {
                    "type": "string",
                    "pattern": "^#[0-9A-F]{6}$"
                  },
                  "rgb": {
                    "type": "object",
                    "properties": {
                      "r": {
                        "type": "integer"
                      },
                      "g": {
                        "type": "integer"
                      },
                      "b": {
                        "type": "integer"
                      }
                    },
                    "required": [
                      "r",
                      "g",
                      "b"
                    ]
                  },
                  "lab": {
                    "type": "object",
                    "description": "CIELAB, D65.",
                    "properties": {
                      "l": {
                        "type": "number"
                      },
                      "a": {
                        "type": "number"
                      },
                      "b": {
                        "type": "number"
                      }
                    },
                    "required": [
                      "l",
                      "a",
                      "b"
                    ]
                  },
                  "lrv": {
                    "type": "object",
                    "description": "Light reflectance value 0-100. source is 'official' when the maker publishes it, otherwise 'calculated' from the color.",
                    "properties": {
                      "value": {
                        "type": "number"
                      },
                      "source": {
                        "type": "string",
                        "enum": [
                          "official",
                          "calculated"
                        ]
                      }
                    },
                    "required": [
                      "value",
                      "source"
                    ]
                  },
                  "url": {
                    "type": "string",
                    "format": "uri",
                    "description": "The color on colorid.org: a RAL code's page, or the paint color's row on its brand and color family page. Link to it when you show the color."
                  },
                  "deltaE": {
                    "type": "number",
                    "description": "CIEDE2000 distance to the requested color; lower is closer."
                  },
                  "verdict": {
                    "type": "object",
                    "description": "veryClose under ΔE 2 (hard to tell apart on a wall), close under 4 (visible side by side), similar up to 6 (a substitute).",
                    "properties": {
                      "level": {
                        "type": "string",
                        "enum": [
                          "veryClose",
                          "close",
                          "similar"
                        ]
                      },
                      "label": {
                        "type": "string"
                      }
                    },
                    "required": [
                      "level",
                      "label"
                    ]
                  }
                },
                "required": [
                  "brand",
                  "code",
                  "name",
                  "hex",
                  "rgb",
                  "lab",
                  "lrv",
                  "url",
                  "deltaE",
                  "verdict"
                ]
              }
            }
          },
          "required": [
            "hex",
            "matches"
          ]
        }
      },
      "attribution": {
        "type": "object",
        "description": "Required credit: link to colorid.org and to the color page.",
        "properties": {
          "required": {
            "type": "boolean"
          },
          "text": {
            "type": "string"
          },
          "url": {
            "type": "string",
            "format": "uri"
          },
          "html": {
            "type": "string"
          }
        },
        "required": [
          "required",
          "text",
          "url",
          "html"
        ]
      }
    },
    "required": [
      "query",
      "maxDeltaE",
      "results",
      "attribution"
    ]
  },
  "annotations": {
    "title": "Match a palette to paint",
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  }
}
```

</details>

### `browse_brand_colors`: Browse a brand's colors

Page through the colors of one brand, optionally narrowed to a color family such as blue or sage-green and to a light reflectance value (LRV) range. Use it for requests like "all blues from Benjamin Moore" or "light grays from Farrow & Ball"; when the user names a color use find_paint_color, when they have a color value use match_color. Colors come lightest first (highest LRV), then in catalog order, so pages are stable. Returns total (every color passing the filters), nextOffset (pass it as offset for the next page; null on the last page) and up to limit colors (max 25); an empty colors array means nothing passed the filters. Read-only; about 60 requests per minute per IP, shared by all tools. Each page is one request.

| Argument | Type | Required | Description |
|---|---|---|---|
| `brand` | string | yes | Brand key from list_brands. An unknown key is an error. |
| `family` | string | no | Only colors in this color family, the grouping of the brand pages on colorid.org. Not available for ral. Default: all families. (one of `white`, `warm-white`, `gray`, `greige`, `beige`, `sage-green`, `green`, `dark-green`, `blue`, `navy`, `purple`, `pink`, `red`, `terracotta`, `orange`, `yellow`, `brown`, `black`) |
| `minLrv` | number | no | Only colors with an LRV at or above this (0-100). Default: no lower bound. (0 to 100) |
| `maxLrv` | number | no | Only colors with an LRV at or below this (0-100); must not be below minLrv. Default: no upper bound. (0 to 100) |
| `limit` | integer | no | Page size: maximum number of colors to return. (1 to 25, default 20) |
| `offset` | integer | no | Number of colors to skip; use nextOffset from the previous page. (0 to 100000, default 0) |

<details><summary>Input and output schema</summary>

```json
{
  "inputSchema": {
    "type": "object",
    "properties": {
      "brand": {
        "type": "string",
        "description": "Brand key from list_brands. An unknown key is an error.",
        "examples": [
          "benjamin-moore",
          "farrow-ball"
        ]
      },
      "family": {
        "type": "string",
        "enum": [
          "white",
          "warm-white",
          "gray",
          "greige",
          "beige",
          "sage-green",
          "green",
          "dark-green",
          "blue",
          "navy",
          "purple",
          "pink",
          "red",
          "terracotta",
          "orange",
          "yellow",
          "brown",
          "black"
        ],
        "description": "Only colors in this color family, the grouping of the brand pages on colorid.org. Not available for ral. Default: all families."
      },
      "minLrv": {
        "type": "number",
        "minimum": 0,
        "maximum": 100,
        "description": "Only colors with an LRV at or above this (0-100). Default: no lower bound."
      },
      "maxLrv": {
        "type": "number",
        "minimum": 0,
        "maximum": 100,
        "description": "Only colors with an LRV at or below this (0-100); must not be below minLrv. Default: no upper bound."
      },
      "limit": {
        "type": "integer",
        "minimum": 1,
        "maximum": 25,
        "default": 20,
        "description": "Page size: maximum number of colors to return."
      },
      "offset": {
        "type": "integer",
        "minimum": 0,
        "maximum": 100000,
        "default": 0,
        "description": "Number of colors to skip; use nextOffset from the previous page."
      }
    },
    "required": [
      "brand"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "object",
        "properties": {
          "brand": {
            "type": "string"
          },
          "family": {
            "type": [
              "string",
              "null"
            ]
          },
          "minLrv": {
            "type": [
              "number",
              "null"
            ]
          },
          "maxLrv": {
            "type": [
              "number",
              "null"
            ]
          },
          "limit": {
            "type": "integer"
          },
          "offset": {
            "type": "integer"
          }
        },
        "required": [
          "brand",
          "family",
          "minLrv",
          "maxLrv",
          "limit",
          "offset"
        ]
      },
      "total": {
        "type": "integer",
        "description": "Colors passing the filters, across all pages."
      },
      "nextOffset": {
        "type": [
          "integer",
          "null"
        ],
        "description": "The offset of the next page, null on the last page."
      },
      "colors": {
        "type": "array",
        "description": "This page, lightest first.",
        "items": {
          "type": "object",
          "properties": {
            "brand": {
              "type": "object",
              "properties": {
                "key": {
                  "type": "string"
                },
                "name": {
                  "type": "string"
                }
              },
              "required": [
                "key",
                "name"
              ]
            },
            "code": {
              "type": "string",
              "description": "The maker's color code (for some brands the code is the name)."
            },
            "name": {
              "type": "string"
            },
            "hex": {
              "type": "string",
              "pattern": "^#[0-9A-F]{6}$"
            },
            "rgb": {
              "type": "object",
              "properties": {
                "r": {
                  "type": "integer"
                },
                "g": {
                  "type": "integer"
                },
                "b": {
                  "type": "integer"
                }
              },
              "required": [
                "r",
                "g",
                "b"
              ]
            },
            "lab": {
              "type": "object",
              "description": "CIELAB, D65.",
              "properties": {
                "l": {
                  "type": "number"
                },
                "a": {
                  "type": "number"
                },
                "b": {
                  "type": "number"
                }
              },
              "required": [
                "l",
                "a",
                "b"
              ]
            },
            "lrv": {
              "type": "object",
              "description": "Light reflectance value 0-100. source is 'official' when the maker publishes it, otherwise 'calculated' from the color.",
              "properties": {
                "value": {
                  "type": "number"
                },
                "source": {
                  "type": "string",
                  "enum": [
                    "official",
                    "calculated"
                  ]
                }
              },
              "required": [
                "value",
                "source"
              ]
            },
            "url": {
              "type": "string",
              "format": "uri",
              "description": "The color on colorid.org: a RAL code's page, or the paint color's row on its brand and color family page. Link to it when you show the color."
            }
          },
          "required": [
            "brand",
            "code",
            "name",
            "hex",
            "rgb",
            "lab",
            "lrv",
            "url"
          ]
        }
      },
      "attribution": {
        "type": "object",
        "description": "Required credit: link to colorid.org and to the color page.",
        "properties": {
          "required": {
            "type": "boolean"
          },
          "text": {
            "type": "string"
          },
          "url": {
            "type": "string",
            "format": "uri"
          },
          "html": {
            "type": "string"
          }
        },
        "required": [
          "required",
          "text",
          "url",
          "html"
        ]
      }
    },
    "required": [
      "query",
      "total",
      "nextOffset",
      "colors",
      "attribution"
    ]
  },
  "annotations": {
    "title": "Browse a brand's colors",
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  }
}
```

</details>

### `list_brands`: List paint brands

List every brand and color standard in the ColorID library with its key, name, type (paint, or standard for RAL Classic), color count and colorid.org page. Call it first to get the valid brand keys for the other tools; it does not list colors (use browse_brand_colors) or search them (use find_paint_color). Takes no arguments and returns all 39 paint brands plus RAL Classic in one answer, in the library's order. Read-only; about 60 requests per minute per IP, shared by all tools.

No arguments.

<details><summary>Input and output schema</summary>

```json
{
  "inputSchema": {
    "type": "object",
    "properties": {},
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "brands": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "key": {
              "type": "string"
            },
            "name": {
              "type": "string"
            },
            "type": {
              "type": "string",
              "enum": [
                "paint",
                "standard"
              ]
            },
            "count": {
              "type": "integer",
              "description": "Number of colors in the library for this brand."
            },
            "url": {
              "type": "string",
              "format": "uri"
            }
          },
          "required": [
            "key",
            "name",
            "type",
            "count",
            "url"
          ]
        }
      },
      "attribution": {
        "type": "object",
        "description": "Required credit: link to colorid.org and to the color page.",
        "properties": {
          "required": {
            "type": "boolean"
          },
          "text": {
            "type": "string"
          },
          "url": {
            "type": "string",
            "format": "uri"
          },
          "html": {
            "type": "string"
          }
        },
        "required": [
          "required",
          "text",
          "url",
          "html"
        ]
      }
    },
    "required": [
      "brands",
      "attribution"
    ]
  },
  "annotations": {
    "title": "List paint brands",
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  }
}
```

</details>

## Examples

Ask your assistant in plain language; it picks the tool:

- "What is Hale Navy?" calls `find_paint_color` with `{"query": "Hale Navy"}`.
- "Which Sherwin-Williams and Benjamin Moore colors are closest to #7F9B8E?" calls `match_color` with `{"hex": "#7F9B8E", "brands": ["sherwin-williams", "benjamin-moore"]}`. `rgb` (`{"r": 127, "g": 155, "b": 142}`) and `lab` (`{"l": 61.6, "a": -12.5, "b": 3.6}`) work in place of `hex`.
- "Match my five-color palette to Behr" calls `match_palette` with `{"colors": ["#7F9B8E", "#D4CDC4", "#1F2E4D"], "brands": ["behr"]}`.
- "Show me the light blues from Benjamin Moore" calls `browse_brand_colors` with `{"brand": "benjamin-moore", "family": "blue", "minLrv": 60}`; pass the returned `nextOffset` as `offset` for the next page.
- "Which brands do you have?" calls `list_brands`.

## Attribution

Free use requires a visible link to https://colorid.org, and to the color's page wherever you show a color. Every result carries the color's `url` and an `attribution` object with ready HTML:

```html
<a href="https://colorid.org/paint/sherwin-williams/agreeable-gray-7029/">Color data by ColorID</a>
```

## Limits

- About 60 requests a minute per client IP, shared with the REST API. Over the limit the server answers HTTP 429 with `Retry-After: 60`; the bridge passes it on as a JSON-RPC error.
- `find_paint_color` returns at most 20 colors, `match_color` at most 10 brands, `match_palette` at most 8 colors with 5 brands each, `browse_brand_colors` at most 25 colors a page (page with `nextOffset`; every page is one request). There is no bulk export.
- One JSON-RPC message per request (no batches), 64 KB at most.

## Protocol

The server is stateless: it keeps no sessions, opens no SSE stream and answers in JSON. Clients on 2025-11-25, 2025-06-18 or 2025-03-26 start with `initialize`. Clients on 2026-07-28 send the version in `_meta` with the `MCP-Protocol-Version` and `Mcp-Method` headers (and `Mcp-Name` for `tools/call`); `server/discover` is supported.

## Contact

dev@colorid.org

## License

MIT, see [LICENSE](LICENSE). The license covers the code and documentation in this repository. The color data served by colorid.org is not part of it; its use is covered by the attribution rule above.
