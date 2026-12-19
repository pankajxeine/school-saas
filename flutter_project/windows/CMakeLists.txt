cmake_minimum_required(VERSION 3.14)
project(saas_admin_flutter LANGUAGES CXX)

set(BINARY_NAME "saas_admin_flutter")
cmake_policy(SET CMP0063 NEW)

set(CMAKE_INSTALL_PREFIX "${CMAKE_CURRENT_BINARY_DIR}/runner" CACHE PATH "Install prefix" FORCE)
add_definitions(-DUNICODE -D_UNICODE)

if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
  set(CMAKE_BUILD_TYPE "Debug" CACHE STRING "Flutter build mode" FORCE)
endif()

include(flutter/generated_plugins.cmake)
add_subdirectory(flutter)
add_subdirectory(runner)
