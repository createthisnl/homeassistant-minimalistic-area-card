FROM node:24-bookworm

RUN npm install --global --force yarn@1.22.22 \
    && mkdir -p /workspace/node_modules /workspace/dist \
    && chown -R node:node /workspace

WORKDIR /workspace
USER node
