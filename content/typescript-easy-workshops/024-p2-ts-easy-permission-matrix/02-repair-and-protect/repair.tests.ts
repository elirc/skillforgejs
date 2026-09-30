export const functionName = "buildMatrix";
export const tests = [
  {
    "name": "read-only viewer",
    "args": [
      [
        "admin",
        "editor",
        "viewer"
      ],
      [
        "posts",
        "users"
      ],
      [
        "viewer:posts:read",
        "viewer:users:read"
      ]
    ],
    "expected": [
      {
        "role": "admin",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      },
      {
        "role": "editor",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      },
      {
        "role": "viewer",
        "cells": {
          "posts": "-R--",
          "users": "-R--"
        }
      }
    ]
  },
  {
    "name": "a double wildcard grants everything",
    "args": [
      [
        "admin",
        "editor",
        "viewer"
      ],
      [
        "posts",
        "users"
      ],
      [
        "admin:*:*"
      ]
    ],
    "expected": [
      {
        "role": "admin",
        "cells": {
          "posts": "CRUD",
          "users": "CRUD"
        }
      },
      {
        "role": "editor",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      },
      {
        "role": "viewer",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      }
    ]
  },
  {
    "name": "letters keep CRUD order regardless of grant order",
    "args": [
      [
        "admin",
        "editor",
        "viewer"
      ],
      [
        "posts",
        "users"
      ],
      [
        "editor:posts:update",
        "editor:posts:create",
        "editor:posts:read"
      ]
    ],
    "expected": [
      {
        "role": "admin",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      },
      {
        "role": "editor",
        "cells": {
          "posts": "CRU-",
          "users": "----"
        }
      },
      {
        "role": "viewer",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      }
    ]
  },
  {
    "name": "a resource wildcard with one action",
    "args": [
      [
        "admin",
        "editor",
        "viewer"
      ],
      [
        "posts",
        "users"
      ],
      [
        "viewer:*:read"
      ]
    ],
    "expected": [
      {
        "role": "admin",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      },
      {
        "role": "editor",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      },
      {
        "role": "viewer",
        "cells": {
          "posts": "-R--",
          "users": "-R--"
        }
      }
    ]
  },
  {
    "name": "unknown roles and resources are ignored",
    "args": [
      [
        "admin",
        "editor",
        "viewer"
      ],
      [
        "posts",
        "users"
      ],
      [
        "ghost:posts:read",
        "viewer:comments:read"
      ]
    ],
    "expected": [
      {
        "role": "admin",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      },
      {
        "role": "editor",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      },
      {
        "role": "viewer",
        "cells": {
          "posts": "----",
          "users": "----"
        }
      }
    ]
  },
  {
    "name": "duplicate grants are harmless",
    "args": [
      [
        "viewer"
      ],
      [
        "posts",
        "users"
      ],
      [
        "viewer:posts:read",
        "viewer:posts:read"
      ]
    ],
    "expected": [
      {
        "role": "viewer",
        "cells": {
          "posts": "-R--",
          "users": "----"
        }
      }
    ]
  },
  {
    "name": "an action wildcard on one resource",
    "args": [
      [
        "editor"
      ],
      [
        "posts",
        "users"
      ],
      [
        "editor:users:*"
      ]
    ],
    "expected": [
      {
        "role": "editor",
        "cells": {
          "posts": "----",
          "users": "CRUD"
        }
      }
    ],
    "hidden": true
  },
  {
    "name": "no roles means no rows",
    "args": [
      [],
      [
        "posts",
        "users"
      ],
      [
        "admin:*:*"
      ]
    ],
    "expected": [],
    "hidden": true
  }
];
