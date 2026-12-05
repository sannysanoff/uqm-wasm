#!/bin/sh
# Build the WebAssembly port. Run from the sc2/ directory:
#   wasm/build-image.sh [extra docker build args...]
#
# The emsdk image is published per architecture (3.1.74 is amd64,
# 3.1.74-arm64 is arm64), so pick the suffix from the Docker server arch.
set -e

host_arch=$(docker version --format '{{.Server.Arch}}')
case "$host_arch" in
	arm64|aarch64) emsdk_arch=-arm64 ;;
	*) emsdk_arch= ;;
esac

exec docker build \
	--build-arg "EMSDK_ARCH=$emsdk_arch" \
	--tag=uqm-wasm \
	-f wasm/Dockerfile \
	"$@" \
	.
