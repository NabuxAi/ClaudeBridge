<?php
/**
 * Plugin Name: Agentra
 * Description: Connect an authorized MCP client to read WordPress content and prepare plain-text draft posts and pages for editorial review.
 * Version: 1.0.0
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * Author: NabuxAI
 * Author URI: https://wpagentra.nabuxai.com/
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: agentra
 */

defined( 'ABSPATH' ) || exit;

/**
 * All operations run as the authenticated WordPress user.
 * No external requests, executable code, filesystem access or generic REST proxy.
 */
function agentra_directory_permission() {
	if ( ! is_user_logged_in() ) {
		return new WP_Error( 'agentra_unauthorized', __( 'Use an authorized WordPress Application Password over HTTPS.', 'agentra' ), array( 'status' => 401 ) );
	}
	if ( ! current_user_can( 'edit_posts' ) && ! current_user_can( 'edit_pages' ) ) {
		return new WP_Error( 'agentra_forbidden', __( 'An editorial capability is required.', 'agentra' ), array( 'status' => 403 ) );
	}
	return true;
}

add_action( 'rest_api_init', function () {
	register_rest_route(
		'agentra/v1',
		'/mcp',
		array(
			'methods'             => 'POST',
			'permission_callback' => 'agentra_directory_permission',
			'callback'            => 'agentra_directory_rpc',
		)
	);
} );

function agentra_directory_catalogue() {
	$post_type = array( 'type' => 'string', 'enum' => array( 'post', 'page' ) );
	$identifier = array( 'type' => 'integer', 'minimum' => 1 );
	$title = array( 'type' => 'string', 'maxLength' => 200 );
	$content = array( 'type' => 'string', 'maxLength' => 30000 );
	$schema = function ( $properties, $required = array() ) {
		return array( 'type' => 'object', 'properties' => (object) $properties, 'required' => $required, 'additionalProperties' => false );
	};
	return array(
		array( 'name' => 'site_info', 'description' => 'Read the site name and URL.', 'inputSchema' => $schema( array() ) ),
		array( 'name' => 'list_posts', 'description' => 'List up to 20 editable posts or pages.', 'inputSchema' => $schema( array( 'post_type' => $post_type, 'page' => array( 'type' => 'integer', 'minimum' => 1, 'maximum' => 100 ) ), array( 'post_type' ) ) ),
		array( 'name' => 'get_post', 'description' => 'Read an editable post or page as plain text.', 'inputSchema' => $schema( array( 'id' => $identifier ), array( 'id' ) ) ),
		array( 'name' => 'create_draft', 'description' => 'Create a plain-text draft; never publishes it.', 'inputSchema' => $schema( array( 'post_type' => $post_type, 'title' => $title, 'content' => $content ), array( 'post_type', 'title', 'content' ) ) ),
		array( 'name' => 'update_draft', 'description' => 'Replace the plain-text title and body of an editable draft only.', 'inputSchema' => $schema( array( 'id' => $identifier, 'title' => $title, 'content' => $content ), array( 'id', 'title', 'content' ) ) ),
	);
}

function agentra_directory_post( $post ) {
	return array(
		'id' => (int) $post->ID,
		'post_type' => $post->post_type,
		'status' => $post->post_status,
		'title' => sanitize_text_field( $post->post_title ),
	);
}

function agentra_directory_validate( $tool, $args ) {
	if ( ! is_array( $args ) ) {
		return false;
	}
	$schemas = array_column( agentra_directory_catalogue(), 'inputSchema', 'name' );
	if ( ! isset( $schemas[ $tool ] ) ) {
		return false;
	}
	$schema = $schemas[ $tool ];
	foreach ( $schema['required'] as $key ) {
		if ( ! array_key_exists( $key, $args ) ) {
			return false;
		}
	}
	foreach ( $args as $key => $value ) {
		if ( ! isset( $schema['properties']->$key ) ) {
			return false;
		}
		$spec = $schema['properties']->$key;
		if ( 'integer' === $spec['type'] && ( ! is_int( $value ) || $value < $spec['minimum'] || ( isset( $spec['maximum'] ) && $value > $spec['maximum'] ) ) ) {
			return false;
		}
		if ( 'string' === $spec['type'] && ( ! is_string( $value ) || ( isset( $spec['maxLength'] ) && strlen( $value ) > $spec['maxLength'] ) || ( isset( $spec['enum'] ) && ! in_array( $value, $spec['enum'], true ) ) ) ) {
			return false;
		}
	}
	return true;
}

/** Encode the body as inert text, including shortcode brackets. */
function agentra_directory_plain_body( $body ) {
	return str_replace( array( '[', ']' ), array( '&#91;', '&#93;' ), esc_html( sanitize_textarea_field( $body ) ) );
}

function agentra_directory_utf8_cut( $text, $limit ) {
	if ( function_exists( 'mb_strcut' ) ) {
		return mb_strcut( $text, 0, $limit, 'UTF-8' );
	}
	$text = substr( $text, 0, $limit );
	for ( $i = 0; $i < 4 && ! preg_match( '//u', $text ); ++$i ) {
		$text = substr( $text, 0, -1 );
	}
	return wp_check_invalid_utf8( $text );
}

function agentra_directory_call( $name, $args ) {
	if ( ! agentra_directory_validate( $name, $args ) ) {
		return new WP_Error( 'agentra_invalid_arguments', __( 'Unknown tool or invalid arguments.', 'agentra' ) );
	}
	if ( 'site_info' === $name ) {
		return array( 'name' => sanitize_text_field( get_bloginfo( 'name' ) ), 'url' => esc_url_raw( home_url( '/' ) ) );
	}
	if ( 'list_posts' === $name || 'create_draft' === $name ) {
		$type = get_post_type_object( $args['post_type'] );
		if ( ! $type || ! current_user_can( $type->cap->edit_posts ) ) {
			return new WP_Error( 'agentra_forbidden', __( 'You cannot edit this post type.', 'agentra' ) );
		}
		if ( 'list_posts' === $name ) {
			$query_args = array(
				'post_type' => $args['post_type'],
				'post_status' => array( 'publish', 'draft', 'pending', 'private' ),
				'posts_per_page' => 20,
				'paged' => isset( $args['page'] ) ? $args['page'] : 1,
				'no_found_rows' => true,
				'ignore_sticky_posts' => true,
			);
			if ( ! current_user_can( $type->cap->edit_others_posts ) ) {
				$query_args['author'] = get_current_user_id();
			}
			if ( ! current_user_can( $type->cap->edit_published_posts ) ) {
				$query_args['post_status'] = array( 'draft', 'pending', 'private' );
			}
			$query_args['perm'] = 'editable';
			$query = new WP_Query( $query_args );
			$posts = array();
			foreach ( $query->posts as $post ) {
				if ( current_user_can( 'edit_post', $post->ID ) ) {
					$posts[] = agentra_directory_post( $post );
				}
			}
			return array( 'posts' => $posts );
		}
		if ( ! current_user_can( $type->cap->create_posts ) ) {
			return new WP_Error( 'agentra_forbidden', __( 'You cannot create this post type.', 'agentra' ) );
		}
		$id = wp_insert_post( wp_slash( array(
			'post_type' => $args['post_type'],
			'post_status' => 'draft',
			'post_author' => get_current_user_id(),
			'post_title' => sanitize_text_field( $args['title'] ),
			'post_content' => agentra_directory_plain_body( $args['content'] ),
		) ), true );
		return is_wp_error( $id ) ? $id : array( 'id' => (int) $id, 'status' => 'draft' );
	}
	$post = get_post( $args['id'] );
	if ( ! $post || ! in_array( $post->post_type, array( 'post', 'page' ), true ) || ! current_user_can( 'edit_post', $post->ID ) ) {
		return new WP_Error( 'agentra_not_editable', __( 'The requested post is not editable by this user.', 'agentra' ) );
	}
	if ( 'get_post' === $name ) {
		return agentra_directory_post( $post ) + array( 'content' => agentra_directory_utf8_cut( wp_strip_all_tags( strip_shortcodes( $post->post_content ) ), 30000 ) );
	}
	if ( 'draft' !== $post->post_status ) {
		return new WP_Error( 'agentra_not_draft', __( 'Only drafts can be changed through Agentra.', 'agentra' ) );
	}
	$id = wp_update_post( wp_slash( array(
		'ID' => $post->ID,
		'post_status' => 'draft',
		'post_title' => sanitize_text_field( $args['title'] ),
		'post_content' => agentra_directory_plain_body( $args['content'] ),
	) ), true );
	return is_wp_error( $id ) ? $id : array( 'id' => (int) $id, 'status' => 'draft' );
}

function agentra_directory_response( $id, $payload, $status = 200 ) {
	$response = new WP_REST_Response( array( 'jsonrpc' => '2.0', 'id' => $id ) + $payload, $status );
	$response->header( 'Cache-Control', 'private, no-store' );
	$response->header( 'Referrer-Policy', 'no-referrer' );
	return $response;
}

function agentra_directory_rpc( WP_REST_Request $request ) {
	if ( strlen( $request->get_body() ) > 131072 ) {
		return agentra_directory_response( null, array( 'error' => array( 'code' => -32600, 'message' => 'Request too large' ) ), 413 );
	}
	$body = $request->get_json_params();
	$id = is_array( $body ) && isset( $body['id'] ) && ( is_string( $body['id'] ) || is_int( $body['id'] ) ) ? $body['id'] : null;
	if ( ! is_array( $body ) || ( $body['jsonrpc'] ?? '' ) !== '2.0' || ! isset( $body['method'] ) || ! is_string( $body['method'] ) ) {
		return agentra_directory_response( $id, array( 'error' => array( 'code' => -32600, 'message' => 'Invalid request' ) ), 400 );
	}
	$method = $body['method'];
	$params = $body['params'] ?? array();
	if ( ! is_array( $params ) ) {
		return agentra_directory_response( $id, array( 'error' => array( 'code' => -32602, 'message' => 'Invalid parameters' ) ), 400 );
	}
	if ( 'notifications/initialized' === $method && ! array_key_exists( 'id', $body ) ) {
		$response = new WP_REST_Response( null, 202 );
		$response->header( 'Cache-Control', 'private, no-store' );
		return $response;
	}
	if ( ! array_key_exists( 'id', $body ) || null === $id ) {
		return agentra_directory_response( null, array( 'error' => array( 'code' => -32600, 'message' => 'A request ID is required' ) ), 400 );
	}
	if ( 'initialize' === $method ) {
		$result = array( 'protocolVersion' => '2025-03-26', 'capabilities' => array( 'tools' => new stdClass() ), 'serverInfo' => array( 'name' => 'wp-agentra', 'version' => '1.0.0' ) );
	} elseif ( 'ping' === $method ) {
		$result = new stdClass();
	} elseif ( 'tools/list' === $method ) {
		$result = array( 'tools' => agentra_directory_catalogue() );
	} elseif ( 'tools/call' === $method && isset( $params['name'] ) && is_string( $params['name'] ) ) {
		$value = agentra_directory_call( $params['name'], $params['arguments'] ?? array() );
		$result = array( 'content' => array( array( 'type' => 'text', 'text' => is_wp_error( $value ) ? $value->get_error_message() : wp_json_encode( $value ) ) ) );
		if ( is_wp_error( $value ) ) {
			$result['isError'] = true;
		}
	} else {
		return agentra_directory_response( $id, array( 'error' => array( 'code' => -32601, 'message' => 'Method not found' ) ) );
	}
	return agentra_directory_response( $id, array( 'result' => $result ) );
}

add_action( 'admin_menu', function () {
	add_management_page( __( 'Agentra', 'agentra' ), __( 'Agentra', 'agentra' ), 'edit_posts', 'agentra', 'agentra_directory_settings' );
} );

function agentra_directory_settings() {
	if ( ! current_user_can( 'edit_posts' ) ) {
		return;
	}
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Agentra', 'agentra' ); ?></h1>
		<p><?php esc_html_e( 'Connect an MCP client using an Application Password for your own WordPress account. Use HTTPS and keep the password private.', 'agentra' ); ?></p>
		<p><code><?php echo esc_html( rest_url( 'agentra/v1/mcp' ) ); ?></code></p>
		<p><a href="<?php echo esc_url( admin_url( 'profile.php#application-passwords-section' ) ); ?>"><?php esc_html_e( 'Manage Application Passwords', 'agentra' ); ?></a></p>
		<p><?php esc_html_e( 'Agentra only reads editable posts and pages and creates or updates plain-text drafts. It never publishes content, executes code, or sends data to an external service on its own.', 'agentra' ); ?></p>
	</div>
	<?php
}
